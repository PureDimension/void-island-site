"use client";

import { useRef, useEffect } from "react";
import { getOverview } from "./api";
import { useResource } from "../../shared/hooks/useResource";
import LoadStatus from "../../shared/components/LoadStatus";
import ReturnMenus from "@/client/shared/components/ReturnMenus";
import ProjectContent from "@/client/shared/components/ProjectContent";
import { useTheme } from "@/client/shared/state/theme";

const PARTICLE_COUNT = 150;
const PARTICLE_SPEED_MIN = 0.2;
const PARTICLE_SPEED_MAX = 0.8;
const PARTICLE_RADIUS_MIN = 0.5;
const PARTICLE_RADIUS_MAX = 1.5;

export default function CelisPage() {
  const resource = useResource(getOverview);
  if (!resource.data) return <LoadStatus {...resource} />;
  return <CelisContent overview={resource.data} />;
}

function CelisContent({ overview }: { overview: Awaited<ReturnType<typeof getOverview>> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { isDarkMode } = useTheme();


  useEffect(() => {
    const canvas = canvasRef.current!;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    if (!ctx) return;
    
    const particleColor = isDarkMode ? "rgba(255, 255, 255, 0.7)" : "#FFFFFF";
    
    let particles: { x: number; y: number; speed: number; radius: number }[] = [];
    let animationFrameId: number;

    const setCanvasSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const initParticles = () => {
      particles = [];
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          speed: PARTICLE_SPEED_MIN + Math.random() * (PARTICLE_SPEED_MAX - PARTICLE_SPEED_MIN),
          radius: PARTICLE_RADIUS_MIN + Math.random() * (PARTICLE_RADIUS_MAX - PARTICLE_RADIUS_MIN),
        });
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.y -= p.speed;
        if (p.y < 0) {
          p.y = canvas.height;
          p.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = particleColor;
        ctx.fill();
      });
      animationFrameId = requestAnimationFrame(animate);
    };

    setCanvasSize();
    initParticles();
    animate();

    const handleResize = () => {
      setCanvasSize();
      initParticles();
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [isDarkMode]);

  return (
    <main className="md:p-6 min-h-screen flex items-center text-white relative">
      
      {/* 1. 背景层容器 */}
      <div className="fixed inset-0 z-[-1]"> {/* 将背景整体置于最底层 */}
        {/* 日间模式背景 */}
        <div
          className="day-gradient absolute inset-0 animate-gradient"
          style={{ opacity: isDarkMode ? 0 : 1, transition: 'opacity 1s ease-in-out' }}
        />
        {/* 夜间模式背景 */}
        <div
          className="night-gradient absolute inset-0 animate-gradient"
          style={{ opacity: isDarkMode ? 1 : 0, transition: 'opacity 1s ease-in-out' }}
        />
      </div>

      {/* 粒子画布 */}
      {/* 确保 z-index 比背景高，比内容低 */}
      <canvas ref={canvasRef} className="fixed inset-0 z-0" />

      {/* 内容层 */}
      <div
        className="relative z-10 md:px-10 flex flex-col items-center w-full"
        style={{
          maxWidth: "1200px",
        }}
      >
        <ReturnMenus />
        <ProjectContent content={overview.content} />
      </div>

      {/* 2. 更新 style 块，为两个独立的背景层定义样式 */}
      <style jsx>{`
        @keyframes gradientFlow {
          0% {
            background-position: 10% 10%;
          }
          50% {
            background-position: 80% 80%;
          }
          100% {
            background-position: 10% 10%;
          }
        }
        
        /* 移除 .animate-gradient 的定义，因为它不再需要 */

        .day-gradient {
          background: linear-gradient(140deg, #d85d5d 0%, #3a325a 100%);
          /* VVV 将动画属性移动到这里 VVV */
          background-size: 200% 200%;
          animation: gradientFlow 15s ease infinite;
        }
        
        .night-gradient {
          background: linear-gradient(140deg, #0b192f 0%, #020c1b 100%);
          /* VVV 动画属性也需要加到这里 VVV */
          background-size: 200% 200%;
          animation: gradientFlow 15s ease infinite;
        }
      `}</style>
    </main>
  );
}
