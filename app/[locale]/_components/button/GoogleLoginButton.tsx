"use client";

import { useState, useEffect, useRef } from "react";
import { useAtom, useSetAtom } from "jotai";
import { userAtom, authLoadingAtom, drawerAtom } from "@/app/atoms/atoms";
import Icon from "../Icon";
import { authService } from "@/services/auth";
import { jwtDecode } from "jwt-decode";
import { trackAuthStart, trackAuthSuccess } from "@/services/funnelEvents";

declare global {
  interface Window {
    google: any;
  }
}

interface GoogleLoginButtonProps {
  variant?: "home" | "drawer";
}

export default function GoogleLoginButton({ variant = "home" }: GoogleLoginButtonProps) {
  const [, setUser] = useAtom(userAtom);
  const [, setAuthLoading] = useAtom(authLoadingAtom);
  const setDrawerState = useSetAtom(drawerAtom);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleLoaded, setGoogleLoaded] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [localDev, setLocalDev] = useState(false);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    setLocalDev(process.env.NODE_ENV === "development" && ["localhost", "127.0.0.1"].includes(window.location.hostname));
    return () => { if (pendingTimer.current) clearTimeout(pendingTimer.current); };
  }, []);

  // Load Google Identity Services script
  useEffect(() => {
    const loadGoogleScript = (): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (window.google?.accounts?.id) {
          setGoogleLoaded(true);
          resolve();
          return;
        }

        if (document.getElementById("google-script")) {
          const checkGoogle = setInterval(() => {
            if (window.google?.accounts?.id) {
              clearInterval(checkGoogle);
              setGoogleLoaded(true);
              resolve();
            }
          }, 100);
          setTimeout(() => {
            clearInterval(checkGoogle);
            reject(new Error("Google script timeout"));
          }, 10000);
          return;
        }

        const script = document.createElement("script");
        script.id = "google-script";
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;

        script.onload = () => {
          setTimeout(() => {
            if (window.google?.accounts?.id) {
              setGoogleLoaded(true);
              resolve();
            } else {
              reject(new Error("Google services not available"));
            }
          }, 500);
        };

        script.onerror = () => reject(new Error("Failed to load Google script"));
        document.head.appendChild(script);
      });
    };

    loadGoogleScript().catch((err) => {
      console.error("Failed to load Google script:", err);
    });
  }, []);

  // ✅ Handle Google credential — stays on current page after login
  const handleCredentialResponse = async (response: { credential: string }) => {
    try {
      console.log("Processing Google credential...");

      const decoded: {
        name: string;
        email: string;
        picture: string;
        sub: string;
      } = jwtDecode(response.credential);

      const result = await authService.googleLogin(response.credential);

      const userWithAvatar = {
        ...result.data.user,
        avatar_url: decoded.picture,
      };

      // Persist tokens
      localStorage.setItem("access_token", result.data.access_token);
      localStorage.setItem("refresh_token", result.data.refresh_token);

      // ✅ Setting userAtom also persists to localStorage via atomWithStorage
      // and automatically flips headerAtom to "in" — no manual setHeaderState needed
      setUser(userWithAvatar);
      trackAuthSuccess("google", result.data.user);
      setDrawerState(null);

      console.log("Google login successful");
    } catch (error) {
      console.error("Google login failed:", error);
      setLoginError("Google sign-in failed. Please try email sign-in below.");
    } finally {
      if (pendingTimer.current) clearTimeout(pendingTimer.current);
      setAuthLoading(false);
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isGoogleLoading || !googleLoaded) {
      console.log("Google not ready or already loading");
      return;
    }

    console.log("Starting Google login process...");
    setLoginError("");
    setIsGoogleLoading(true);
    setAuthLoading(true);
    // GIS origin/popup failures may never call the credential callback.
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => {
      setIsGoogleLoading(false);
      setAuthLoading(false);
      setLoginError("Google sign-in did not finish. You can retry or use email sign-in below.");
    }, 20000);

    try {
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
      if (!clientId) throw new Error("Google Client ID not found");

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
        context: "signin",
      });

      trackAuthStart("google");
      const tempButtonContainer = document.createElement("div");
      tempButtonContainer.style.cssText =
        "position:absolute;top:-9999px;left:-9999px";
      document.body.appendChild(tempButtonContainer);

      window.google.accounts.id.renderButton(tempButtonContainer, {
        theme: "outline",
        size: "large",
        type: "standard",
        shape: "rectangular",
        text: "signin_with",
        logo_alignment: "left",
        width: 250,
      });

      setTimeout(() => {
        const googleButton = tempButtonContainer.querySelector(
          '[role="button"]'
        ) as HTMLElement;

        if (googleButton) {
          googleButton.click();
        } else {
          window.google.accounts.id.prompt((notification: any) => {
            if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
              setIsGoogleLoading(false);
              setAuthLoading(false);
            }
          });
        }

        setTimeout(() => {
          if (document.body.contains(tempButtonContainer)) {
            document.body.removeChild(tempButtonContainer);
          }
        }, 1000);
      }, 100);
    } catch (error) {
      console.error("Google login initialization failed:", error);
      setIsGoogleLoading(false);
      setAuthLoading(false);
    }
  };

  const sharedClasses =
    "flex items-center justify-center border border-gray-300 bg-white hover:bg-gray-50 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

  const variantClasses =
    variant === "home"
      ? "h-14 px-7 rounded-xl text-lg font-normal"
      : "h-10 px-4 rounded-md text-sm font-normal w-full";

  return (
    <>
    <button
      onClick={handleGoogleLogin}
      disabled={isGoogleLoading || !googleLoaded}
      className={`${sharedClasses} ${variantClasses}`}
    >
      <Icon name="google" size={variant === "home" ? 6 : 5} />
      <span className="ml-2.5 font-normal">
        {!googleLoaded
          ? "Loading..."
          : isGoogleLoading
          ? "Signing in..."
          : "Continue with Google"}
      </span>
    </button>
    {localDev && <p className="mt-2 text-xs text-amber-800">Local development: Google requires this exact origin ({typeof window !== "undefined" ? window.location.origin : ""}) in its Authorized JavaScript origins. You can also use your account email and verification code below.</p>}
    {loginError && <p role="alert" className="mt-2 text-xs text-red-700">{loginError}</p>}
    </>
  );
}
