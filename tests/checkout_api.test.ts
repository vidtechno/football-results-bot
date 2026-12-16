import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/supabase/server', () => ({ createAdminClient: vi.fn() }));
vi.mock('@/lib/notifications/inSite', () => ({ createInSiteNotification: vi.fn() }));

import { createCheckoutPayment, verifyCheckoutPayment, getCheckoutPaymentMethods } from '@/lib/payments/checkout';

// checkout.uz'ning HAQIQIY javoblari (2026-12 da sinov invoysi orqali olingan, https://checkout.uz/llm.txt ga mos).
const CREATE_RESPONSE = {
  status: 'success',
  payment: {
    _id: 25582,
    _uuid: 'fa863098-9df5-43aa-bbbb-000000000000',
    _url: 'https://checkout.uz/pay/fa863098-9df5-43aa-bbbb-000000000000',
    _amount: 1000,
    _status: 'pending',
    _pay_via: {},
    _return_url: 'https://manbora.uz/hisob/natija',
    _lifteme: { _second: 3600, _hour: 1 },
  },
};
const STATUS_PENDING = { status: 'success', data: { id: '25582', amount: '1000.00', status: 'pending', created_at: '2026-12-17 01:09:06', paid_at: null } };
const STATUS_PAID = { status: 'success', data: { id: '25582', amount: '1000.00', status: 'paid', created_at: '2026-12-17 01:09:06', paid_at: '2026-12-17 01:10:00' } };

function mockFetch(json: unknown, status = 200) {
  const fn = vi.fn(async () => new Response(JSON.stringify(json), { status }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('checkout.uz API mijozi', () => {
  beforeEach(() => {
    process.env.CHECKOUT_UZ_API_KEY = 'test-key';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('create_payment javobidan payment._id, _uuid va _url ni oladi', async () => {
    const fetchMock = mockFetch(CREATE_RESPONSE);
    const res = await createCheckoutPayment({ amount: 5000, description: 'x', returnUrl: 'https://manbora.uz/a', webhookUrl: 'https://manbora.uz/b' });
    expect(res.orderId).toBe('25582');
    expect(res.uuid).toBe(CREATE_RESPONSE.payment._uuid);
    expect(res.paymentUrl).toBe(CREATE_RESPONSE.payment._url);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ amount: 5000, description: 'x', return_url: 'https://manbora.uz/a', webhook_url: 'https://manbora.uz/b' });
  });

  it('kutilayotgan (pending) to‘lovni to‘langan deb hisoblamaydi — yuqoridagi "status: success" ga aldanmaydi', async () => {
    mockFetch(STATUS_PENDING);
    const v = await verifyCheckoutPayment('25582', CREATE_RESPONSE.payment._uuid);
    expect(v.paid).toBe(false);
    expect(v.status).toBe('pending');
  });

  it('data.status = paid bo‘lsa to‘langan deb, summani son sifatida qaytaradi', async () => {
    mockFetch(STATUS_PAID);
    const v = await verifyCheckoutPayment('25582', null);
    expect(v.paid).toBe(true);
    expect(v.amount).toBe(1000);
  });

  it('status_payment ga id va uuid dan faqat bittasini yuboradi', async () => {
    const fetchMock = mockFetch(STATUS_PENDING);
    await verifyCheckoutPayment('25582', 'some-uuid');
    await verifyCheckoutPayment('25582', null);
    const bodies = fetchMock.mock.calls.map((c) => JSON.parse(String((c as unknown as [string, RequestInit])[1].body)));
    expect(bodies[0]).toEqual({ uuid: 'some-uuid' });
    expect(bodies[1]).toEqual({ id: 25582 });
  });

  it('get_payment_methods: data massivini o‘qiydi', async () => {
    mockFetch({ status: 'success', data: [{ key: 'payme', name: 'Payme - O‘zbekiston', logo_light: null }, { key: 'card', name: 'Uzcard/Humo' }] });
    const list = await getCheckoutPaymentMethods();
    expect(list.map((m) => m.key)).toEqual(['payme', 'card']);
  });
});
