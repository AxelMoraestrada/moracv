import Link from 'next/link';
import { BUILDER_HREF } from '../content/nav';

type Props = {
  children: React.ReactNode;
  size?: 'sm' | 'lg';
  /** primary: relleno carmesí · secondary: contorno · inverted: para fondos oscuros */
  variant?: 'primary' | 'secondary' | 'inverted' | 'inverted-outline';
  href?: string;
};

/** Único origen de los enlaces al constructor: todos los botones "Armar/Crear mi CV" usan este componente. */
export function CtaButton({ children, size = 'lg', variant = 'primary', href = BUILDER_HREF }: Props) {
  const sizing = size === 'lg' ? 'px-6 py-3.5 text-lg' : 'px-4 py-2 text-sm';
  const colors = {
    primary: 'bg-crimson text-white hover:bg-crimson-dark',
    secondary: 'border-2 border-ink bg-transparent text-ink hover:bg-ink hover:text-white',
    inverted: 'bg-white text-crimson hover:bg-paper',
    'inverted-outline': 'border-2 border-white bg-transparent text-white hover:bg-white hover:text-ink',
  }[variant];
  return (
    <Link href={href} className={`inline-block rounded text-center font-semibold transition-colors ${sizing} ${colors}`}>
      {children}
    </Link>
  );
}
