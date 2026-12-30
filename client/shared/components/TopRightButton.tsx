"use client";
import { useFilter } from "@/client/shared/state/FilterContext";
import { useEffect, useState } from "react";

export default function TopRightButton({ isMobile }: { isMobile: boolean }) {
    const { filterOn, setFilterOn } = useFilter();
    const [buttonStyle, setButtonStyle] = useState<{ width: number; height: number; top: number; right: number; fontSize?: number; innerFontSize?: number }>({
        width: 78,
        height: 32,
        top: 20,
        right: 20,
    }); // 默认按钮大小和位置

    useEffect(() => {
        // 根据传入的 isMobile 动态调整按钮大小和位置
        setButtonStyle({
            width: isMobile ? 64 : 78,
            height: isMobile ? 26 : 32,
            top: isMobile ? 16 : 20,
            right: isMobile ? 16 : 20,
            fontSize: isMobile ? 15 : 20,
            innerFontSize: isMobile ? 10 : 12,
        });
    }, [isMobile]);

    return (
        <div
            style={{
                position: "fixed",
                backgroundColor: "rgba(10, 14, 22, 0.78)",
                padding: isMobile ? "8px 12px" : "10px 16px",
                borderRadius: "10px",
                border: "1.5px solid rgba(255, 255, 255, 0.78)",
                boxShadow: "0 8px 22px rgba(0, 0, 0, 0.34)",
                top: `${buttonStyle.top}px`, // 动态顶部距离
                right: `${buttonStyle.right}px`, // 动态右侧距离
                zIndex: 20, // 确保通常来说显示在最顶层
                display: "flex",
                alignItems: "center",
            }}
        >
            <span
                style={{
                    color: "white",
                    fontSize: `${buttonStyle.fontSize}px`,
                    fontWeight: "bold",
                    marginRight: "10px",
                    textShadow: "2px 2px 5px #000",
                }}
            >
                认知滤网
            </span>
            <div
                onClick={() => setFilterOn(!filterOn)}
                style={{
                    width: `${buttonStyle.width}px`, // 动态宽度
                    height: `${buttonStyle.height}px`, // 动态高度
                    backgroundColor: filterOn ? "#ffa500" : "#444",
                    borderRadius: `${buttonStyle.height / 2}px`, // 保持按钮为圆角
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "5px",
                    cursor: "pointer",
                    boxShadow: filterOn
                        ? "0 0 15px 5px rgba(255,165,0,0.6)"
                        : "0 0 5px rgba(0,0,0,0.5)",
                    position: "relative",
                }}
            >
                <div
                    style={{
                        position: "absolute",
                        top: "50%",
                        left: filterOn
                            ? `calc(100% - ${buttonStyle.height}px)` // 动态调整滑块位置
                            : "0px",
                        transform: "translateY(-50%)",
                        width: `${buttonStyle.height}px`, // 滑块宽度与按钮高度一致
                        height: `${buttonStyle.height}px`, // 滑块高度与按钮高度一致
                        borderRadius: "50%", // 保持滑块为圆形
                        backgroundColor: "white",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "bold",
                        fontSize: `${buttonStyle.innerFontSize}px`, // 动态字体大小
                        color: filterOn ? "#ffa500" : "#444",
                        boxShadow: "0 0 5px rgba(0,0,0,0.3)",
                        transition: "left 0.3s ease",
                    }}
                >
                    {filterOn ? "ON" : "OFF"}
                </div>
            </div>
        </div>
    );
}