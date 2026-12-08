import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { Button, Input, Modal, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { buildWhatsAppShareUrl } from '@/lib/formatters';

interface WhatsAppShareModalProps {
  open: boolean;
  onClose: () => void;
  initialMessage: string;
  campaignTitle?: string;
  defaultPhone?: string;
}

export function WhatsAppShareModal({
  open,
  onClose,
  initialMessage,
  campaignTitle,
  defaultPhone = '',
}: WhatsAppShareModalProps) {
  const { toast } = useToast();
  const [message, setMessage] = useState(initialMessage);
  const [phone, setPhone] = useState(defaultPhone);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMessage(initialMessage);
    setPhone(defaultPhone);
    setCopied(false);
  }, [open, initialMessage, defaultPhone]);

  const shareUrl = buildWhatsAppShareUrl(message, phone);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast({ variant: 'success', title: 'WhatsApp message copied' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ variant: 'error', title: 'Clipboard permission denied' });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="WhatsApp Campaign Assistant"
      description={
        campaignTitle
          ? `Turn "${campaignTitle}" into a ready-to-send WhatsApp broadcast or chat link.`
          : 'Edit your message and launch a one-click wa.me share link.'
      }
      footer={
        <>
          <Button variant="secondary" pill onClick={handleCopy} leftIcon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}>
            {copied ? 'Copied' : 'Copy Text'}
          </Button>
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-brand-400/30 bg-gradient-to-r from-emerald-500 to-brand-500 px-5 text-sm font-semibold text-ink-on-brand shadow-glow transition hover:brightness-110"
          >
            <MessageCircle className="h-4 w-4" />
            Share via wa.me
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Target Customer WhatsApp Number (optional)"
          placeholder="Leave blank to pick contacts inside WhatsApp, or enter 10-digit number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          hint="Indian 10-digit numbers automatically prefix +91."
        />
        <Textarea
          label="WhatsApp Message"
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <div className="rounded-md border border-line-subtle bg-surface-elevated p-3 text-[11px] text-ink-muted break-all">
          <span className="font-semibold text-ink-secondary">Click-to-chat link: </span>
          {shareUrl}
          <p className="mt-1.5 text-ink-secondary">
            Clicking <strong>Share via wa.me</strong> opens WhatsApp in a new tab so you can review and send manually — messages are never sent automatically.
          </p>
        </div>
      </div>
    </Modal>
  );
}
