import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, useIsPresent, useReducedMotion } from 'motion/react';
import * as motion from 'motion/react-m';
import AuthShowcase from '../components/AuthShowcase';
import '../pages/AuthPages.css';

const compactQuery = '(max-width: 900px)';
const subscribeCompact = (notify) => {
  const query = window.matchMedia(compactQuery);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const isCompact = () => window.matchMedia(compactQuery).matches;

function FormSlot({ register, simple, reduceMotion, children }) {
  const present = useIsPresent();
  const ref = useRef(null);
  return <motion.div ref={ref} inert={!present} aria-hidden={!present || undefined}
    data-exiting={!present || undefined}
    className={`auth-form-slot${register ? ' auth-form-slot--register' : ''}`}
    initial={{ opacity: 0, visibility: 'hidden' }} animate={{ opacity: 1, visibility: 'visible' }}
    exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : 0.18 } }}
    transition={{ duration: reduceMotion ? 0 : 0.24, delay: simple ? 0 : 0.38 }}
    onAnimationComplete={() => {
      // Motion aplica visibility al completar la animación; enfoca en el siguiente frame.
      if (present) requestAnimationFrame(() => ref.current?.querySelector('h1')?.focus({ preventScroll: true }));
    }}>
    {children}
  </motion.div>;
}

// Permanece montado entre /login y /registro; el recurso visual nunca se duplica.
export default function AuthLayout() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const register = pathname === '/registro';
  const reduceMotion = useReducedMotion();
  const compact = useSyncExternalStore(subscribeCompact, isCompact);
  const simple = reduceMotion || compact;

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return <main className={`auth-layout${register ? ' auth-layout--register' : ''}`}>
    <motion.div className="auth-visual" initial={false}
      animate={{ x: compact ? '0%' : register ? '-100%' : '0%' }}
      transition={{ duration: simple ? 0 : 0.76, ease: [0.65, 0, 0.35, 1] }}>
      <AuthShowcase />
    </motion.div>
    <AnimatePresence initial={false} mode="sync">
      <FormSlot key={pathname} register={register} simple={simple} reduceMotion={reduceMotion}>
        {outlet}
      </FormSlot>
    </AnimatePresence>
  </main>;
}
