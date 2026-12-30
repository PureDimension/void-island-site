"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

const DEFAULT_ITERATIONS = 120000;

function base64ToBytes(base64: string) {
  const binary = window.atob(base64);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getPassphraseCandidates(value: string) {
  // Older files used the exact sequence of Unicode code points supplied to the CLI.
  return new Set([value, ...["NFC", "NFD", "NFKC", "NFKD"].map(form => value.normalize(form))]);
}

async function buildVerify(passphrase: string, salt: string, iv: string) {
  const data = new TextEncoder().encode(`verify|${salt}|${iv}|${passphrase}`);
  const digest = await window.crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

async function decryptContent({ ciphertext, passphrase, salt, iv, iterations }: { ciphertext: string; passphrase: string; salt: string; iv: string; iterations: number | null }) {
  const importedKey = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  const key = await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: base64ToBytes(salt),
      iterations: iterations || DEFAULT_ITERATIONS,
      hash: "SHA-256",
    },
    importedKey,
    {
      name: "AES-GCM",
      length: 256,
    },
    false,
    ["decrypt"]
  );

  const decrypted = await window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: base64ToBytes(iv),
    },
    key,
    base64ToBytes(ciphertext)
  );

  return new TextDecoder().decode(decrypted);
}

export default function EncryptedBlogContent({
  ciphertext,
  verify,
  salt,
  iv,
  iterations,
  isDarkMode,
  isMobile = false,
  onUnlock,
}: { ciphertext: string; verify: string | null; salt: string | null; iv: string | null; iterations: number | null;
  isDarkMode: boolean; isMobile?: boolean; onUnlock: (markdown: string) => void;
}) {
  const initialPassphrase = useSearchParams().get("key") || "";
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isUnlocking, setIsUnlocking] = useState(false);

  useEffect(() => {
    input.current!.value = initialPassphrase;
    setErrorMessage("");
  }, [initialPassphrase, ciphertext]);

  async function handleUnlock() {
    const rawPassphrase = input.current!.value;
    if (composing.current || isUnlocking) return;
    if (!rawPassphrase) {
      setErrorMessage("请输入口令。");
      return;
    }

    if (!window.crypto?.subtle) {
      setErrorMessage(window.isSecureContext ? "当前浏览器缺少解密功能，请使用支持 Web Crypto 的浏览器。" : "请通过 HTTPS 打开页面后解密。");
      return;
    }
    if (!verify || !salt || !iv) {
      setErrorMessage("该加密文件缺少必要参数，暂时无法解密。");
      return;
    }

    setIsUnlocking(true);
    setErrorMessage("");

    try {
      const candidates = getPassphraseCandidates(rawPassphrase);

      for (const candidate of candidates) {
        const nextVerify = await buildVerify(candidate, salt, iv);
        if (nextVerify !== verify) {
          continue;
        }

        const markdown = await decryptContent({
          ciphertext,
          passphrase: candidate,
          salt,
          iv,
          iterations,
        });

        onUnlock(markdown);
        return;
      }

      setErrorMessage("口令错误，请重新输入。");
    } catch {
      setErrorMessage("解密失败，请确认口令和文件格式是否正确。");
    } finally {
      setIsUnlocking(false);
    }
  }

  return (
    <div
      className={`mx-auto mt-8 max-w-xl rounded-lg border-2 p-5 ${
        isDarkMode
          ? "border-gray-600 bg-gray-900/80 text-white"
          : "border-gray-300 bg-gray-50 text-black"
      }`}
    >
      <p className="mb-4 text-center text-base font-semibold">
        该文件为加密文件，需要输入口令
      </p>
      <div className={`flex gap-3 ${isMobile ? "flex-col" : "items-stretch"}`}>
        <input
          type="text"
          ref={input}
          defaultValue={initialPassphrase}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={() => { composing.current = false; }}
          onKeyDown={event => {
            if (event.key !== "Enter" || composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
            event.preventDefault();
            handleUnlock();
          }}
          placeholder="请输入口令"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          enterKeyHint="done"
          className={`min-w-0 flex-1 rounded border px-3 py-2 outline-none ${
            isDarkMode
              ? "border-gray-500 bg-black text-white placeholder:text-gray-400"
              : "border-gray-300 bg-white text-black placeholder:text-gray-500"
          }`}
        />
        <button
          type="button"
          onClick={handleUnlock}
          disabled={isUnlocking}
          className={`rounded px-4 py-2 font-semibold transition ${isMobile ? "w-full" : ""} ${
            isDarkMode
              ? "bg-white text-black hover:bg-gray-200 disabled:bg-gray-500"
              : "bg-black text-white hover:bg-gray-800 disabled:bg-gray-400"
          }`}
        >
          {isUnlocking ? "校验中" : "确认"}
        </button>
      </div>
      {errorMessage ? <p className="mt-3 text-sm text-red-500">{errorMessage}</p> : null}
    </div>
  );
}
