import { NextResponse, type NextRequest } from 'next/server';
import { verificarToken } from '@/lib/auth/session';

export async function middleware(request: NextRequest) {
  const token = request.cookies.get('sessao')?.value;
  const sessao = token ? await verificarToken(token) : null;

  if (!sessao) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
