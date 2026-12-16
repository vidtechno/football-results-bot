import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit, dbErrorMessage } from '@/lib/server/guard';
import { notifyUser } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

type Body =
  | { action: 'block'; reason?: string }
  | { action: 'unblock' }
  | { action: 'set_password'; password: string }
  | { action: 'adjust'; direction: 'credit' | 'debit'; amount: number; reason: string };

export const POST = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const body = await readJson<Body>(request);
  const db = createAdminClient();
  const { data: target } = await db.from('profiles').select('id, username, is_admin').eq('id', id).maybeSingle();
  if (!target) return fail('Foydalanuvchi topilmadi', 404);
  const now = new Date().toISOString();

  switch (body.action) {
    case 'block': {
      if (target.is_admin) return fail('Administratorni bloklab bo‘lmaydi');
      const reason = (body.reason || '').trim().slice(0, 300) || null;
      await db.from('user_admin_state').upsert(
        { user_id: id, is_blocked: true, blocked_at: now, blocked_reason: reason, blocked_by: admin.id, updated_at: now },
        { onConflict: 'user_id' },
      );
      await db.auth.admin.updateUserById(id, { ban_duration: '876000h' } as any);
      await audit(admin.id, 'block_user', 'profile', id, { reason });
      return ok();
    }
    case 'unblock': {
      await db.from('user_admin_state').upsert(
        { user_id: id, is_blocked: false, blocked_at: null, blocked_reason: null, blocked_by: null, updated_at: now },
        { onConflict: 'user_id' },
      );
      await db.auth.admin.updateUserById(id, { ban_duration: 'none' } as any);
      await audit(admin.id, 'unblock_user', 'profile', id);
      return ok();
    }
    case 'set_password': {
      const pw = String(body.password || '');
      if (pw.length < 8) return fail(`Parol kamida 8 ta belgidan iborat bo‘lsin`);
      if (pw.length > 72) return fail('Parol juda uzun');
      const { error } = await db.auth.admin.updateUserById(id, { password: pw });
      if (error) return fail('Parolni o‘zgartirib bo‘lmadi');
      await audit(admin.id, 'set_user_password', 'profile', id);
      return ok();
    }
    case 'adjust': {
      const amount = Math.floor(Number(body.amount));
      const reason = String(body.reason || '').trim();
      if (!Number.isFinite(amount) || amount <= 0) return fail('Summani to‘g‘ri kiriting');
      if (reason.length < 3) return fail('Sababini yozing');
      if (!['credit', 'debit'].includes(body.direction)) return fail('Amal turini tanlang');
      const { data, error } = await db.rpc('admin_adjust_wallet_balance', {
        p_target_user_id: id,
        p_action: body.direction,
        p_amount: amount,
        p_reason: reason,
        p_admin_id: admin.id,
      });
      if (error) return fail(dbErrorMessage(error));
      await notifyUser(
        id,
        'wallet_adjustment',
        body.direction === 'credit' ? 'Balansingiz to‘ldirildi' : 'Balansingizdan yechildi',
        `${amount.toLocaleString('ru-RU')} so‘m. Izoh: ${reason}`,
        '/kabinet',
      );
      return ok({ result: data });
    }
    default:
      return fail('Noma’lum amal');
  }
});
