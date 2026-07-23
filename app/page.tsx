import { redirect } from 'next/navigation';

// A raiz do app é a Dashboard. Sem sessão, o middleware de /admin manda p/ /login.
export default function HomePage() {
  redirect('/admin/visao-geral');
}
