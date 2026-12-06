'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/i18n/locale-context';
import { useEmbeddedSignup } from '../hooks/use-whatsapp';
import { parseSignupMessage, type SignupSession } from '../lib/embedded-signup';

interface FbLoginResponse {
  authResponse?: { code?: string } | null;
}

interface FbSdk {
  init: (opts: Record<string, unknown>) => void;
  login: (cb: (r: FbLoginResponse) => void, opts: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    FB?: FbSdk;
    fbAsyncInit?: () => void;
  }
}

const SDK_ID = 'facebook-jssdk';
const META_ORIGINS = ['https://www.facebook.com', 'https://web.facebook.com'];

/** PHP settings view "Connect WhatsApp": Meta Embedded Signup → backend callback. */
export function EmbeddedSignupButton({ appId, configId }: { appId: string; configId: string }) {
  const t = useTranslations();
  const signup = useEmbeddedSignup();
  const session = useRef<SignupSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!META_ORIGINS.includes(event.origin)) return;
      const parsed = parseSignupMessage(event.data);
      if (parsed) session.current = parsed;
    };
    window.addEventListener('message', onMessage);
    window.fbAsyncInit = () => {
      window.FB?.init({ appId, autoLogAppEvents: true, xfbml: true, version: 'v21.0' });
      setReady(true);
    };
    if (window.FB) {
      window.fbAsyncInit();
    } else if (!document.getElementById(SDK_ID)) {
      const js = document.createElement('script');
      js.id = SDK_ID;
      js.async = true;
      js.src = 'https://connect.facebook.net/en_US/sdk.js';
      document.body.appendChild(js);
    }
    return () => window.removeEventListener('message', onMessage);
  }, [appId]);

  const connect = () => {
    if (!window.FB) {
      toast.error(t('admin.whatsapp.signup.sdkMissing', 'Meta SDK is still loading — try again in a moment'));
      return;
    }
    window.FB.login(
      (response) => {
        const code = response.authResponse?.code;
        if (!code) return;
        signup.mutate(
          {
            code,
            waba_id: session.current?.waba_id ?? '',
            phone_number_id: session.current?.phone_number_id ?? '',
          },
          {
            onSuccess: () => toast.success(t('admin.whatsapp.signup.connected', 'WhatsApp successfully connected!')),
          },
        );
      },
      {
        config_id: configId,
        response_type: 'code',
        override_default_response_type: true,
        extras: { setup: {}, featureType: '', sessionInfoVersion: '2' },
      },
    );
  };

  return (
    <Button type="button" size="sm" onClick={connect} disabled={!ready || signup.isPending}>
      <Link2 className="mr-1.5 h-4 w-4" />
      {signup.isPending
        ? t('admin.whatsapp.signup.connecting', 'Connecting WhatsApp…')
        : t('admin.whatsapp.signup.connect', 'Connect with Meta')}
    </Button>
  );
}
