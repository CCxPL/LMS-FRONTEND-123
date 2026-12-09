import type { ReactNode } from 'react';
import './AuthShell.css';

type AuthVariant = 'login' | 'forgot' | 'change';
const images: Record<AuthVariant, string> = {
  login: 'bg9.png',
  forgot: 'fg4.png',
  change: 'LoginForceImage.jpeg',
};
const asset = (name: string) => `${import.meta.env.BASE_URL}${name}`;

export const CourseHiveBrand = () => (
  <div className="ch-classic-brand">
    <img src={asset('WhatsApp_Image_2026-03-13_at_12.13.36_PM-removebg-preview.png')} alt="CourseHive" />
  </div>
);

export default function AuthShell({ children, variant = 'login' }: { children: ReactNode; variant?: AuthVariant }) {
  return (
    <main className="ch-auth auth-page-container ch-classic-auth">
      <div className={`ch-classic-stage ch-classic-${variant}`}>
        <div className="ch-classic-art" aria-hidden="true">
          <img src={asset(images[variant])} alt="" />
        </div>
        <section className="ch-classic-card auth-card" aria-label="Account access">
          {children}
        </section>
      </div>
    </main>
  );
}
