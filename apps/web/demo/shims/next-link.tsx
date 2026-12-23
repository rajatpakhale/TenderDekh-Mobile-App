import { forwardRef, type AnchorHTMLAttributes } from 'react';
import { hrefFor, navigate } from '../router';

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string; replace?: boolean; scroll?: boolean; prefetch?: boolean };

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, replace, scroll, prefetch: _p, onClick, ...rest }, ref) {
  return (
    <a
      ref={ref}
      href={hrefFor(href)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(href, { replace, scroll });
      }}
      {...rest}
    />
  );
});
export default Link;
