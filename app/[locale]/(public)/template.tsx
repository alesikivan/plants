// Re-mounted on every navigation (unlike layout): gentle page enter animation.
// motion-safe: skipped when the OS asks for reduced motion.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="motion-safe:animate-page-in">{children}</div>;
}
