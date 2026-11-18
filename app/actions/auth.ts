'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { authenticate, createToken, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function loginAction(prevState: { error?: string } | null, formData: FormData) {
  const email = (formData.get('email') as string) || '';
  const password = (formData.get('password') as string) || '';

  if (!email || !password) {
    return { error: 'Sila masukkan alamat emel dan kata laluan rasmi.' };
  }

  const result = await authenticate(email, password);

  if (!result.success || !result.user) {
    return { error: result.error || 'Log masuk gagal.' };
  }

  // Create session token and set cookie
  const token = createToken({
    userId: result.user.userId,
    nama: result.user.nama,
    email: result.user.email,
    role: result.user.role,
    unitId: result.user.unitId,
    unitNama: result.user.unitNama,
    unitKod: result.user.unitKod,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  });

  if (result.user.role === 'admin') {
    redirect('/admin/dashboard');
  } else {
    redirect('/pic/dashboard');
  }
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  redirect('/login?logout=1');
}
