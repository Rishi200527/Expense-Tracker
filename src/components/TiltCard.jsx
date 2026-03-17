import React from 'react';
import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';

const TiltCard = ({ children, color = "blue" }) => {
    const x = useMotionValue(0);
    const y = useMotionValue(0);

    const mouseXSpring = useSpring(x);
    const mouseYSpring = useSpring(y);

    const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["12deg", "-12deg"]);
    const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-12deg", "12deg"]);

    const handleMouseMove = (e) => {
        const rect = e.target.getBoundingClientRect();

        const width = rect.width;
        const height = rect.height;

        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const xPct = mouseX / width - 0.5;
        const yPct = mouseY / height - 0.5;

        x.set(xPct);
        y.set(yPct);
    };

    const handleMouseLeave = () => {
        x.set(0);
        y.set(0);
    };

    const colorClasses = {
        blue: "from-blue-500/10 to-blue-500/5 border-blue-200/50 shadow-blue-500/10",
        green: "from-emerald-500/10 to-emerald-500/5 border-emerald-200/50 shadow-emerald-500/10",
        purple: "from-violet-500/10 to-violet-500/5 border-violet-200/50 shadow-violet-500/10",
        red: "from-rose-500/10 to-rose-500/5 border-rose-200/50 shadow-rose-500/10",
        yellow: "from-amber-500/10 to-amber-500/5 border-amber-200/50 shadow-amber-500/10"
    };

    const bgClass = colorClasses[color] || colorClasses.blue;

    return (
        <motion.div
            style={{
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className={`relative w-full rounded-3xl border ${bgClass} bg-gradient-to-br backdrop-blur-xl shadow-xl overflow-hidden cursor-default group hover:shadow-2xl transition-shadow duration-500`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
        >
            <div
                style={{ transform: "translateZ(30px)" }}
                className="relative z-10"
            >
                {children}
            </div>

            {/* Glossy effect */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent pointer-events-none" />
        </motion.div>
    );
};

export default TiltCard;
