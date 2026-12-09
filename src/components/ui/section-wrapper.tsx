"use client";

import { motion } from "framer-motion";

export default function SectionWrapper({
  children,
  id,
}: {
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <motion.div
      id={id}
      className="site-section"
      // A flat fade-up that plays once. The old 3D tilt (rotateX + perspective) on
      // tall sections pushed their lower half over the next section while exiting.
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      viewport={{ once: true, margin: '-60px' }}
      style={{ background: 'var(--bg)' }}
    >
      {children}
    </motion.div>
  );
}