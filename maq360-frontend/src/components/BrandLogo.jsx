import './BrandLogo.css';

const assets = `${import.meta.env.BASE_URL}brand/`;

export default function BrandLogo({ variant = 'both', className = '', decorative = false }) {
  const label = decorative ? '' : 'MAQ360';

  return (
    <span className={`brand-logo ${className}`.trim()} role={label ? 'img' : undefined} aria-label={label || undefined}>
      {variant !== 'wordmark' && (
        <img className="brand-logo__symbol" src={`${assets}maq360-simbolo.svg`} alt="" width="200" height="197" />
      )}
      {variant !== 'symbol' && (
        <img className="brand-logo__wordmark" src={`${assets}maq360-logotipo.svg`} alt="" width="234" height="58" />
      )}
    </span>
  );
}
