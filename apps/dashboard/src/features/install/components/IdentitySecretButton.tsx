import { Info, KeyRound, RefreshCw } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCurrentAgentState } from '@/features/auth/api/auth-api'
import { useRotateIdentitySecretMutation } from '../api/workspace-identity-api'
import { CodeBlock } from './CodeBlock'

interface IdentitySecretButtonProps {
  hasSecret: boolean
}

export function IdentitySecretButton({ hasSecret }: IdentitySecretButtonProps) {
  const { t } = useTranslation()
  const [rotateSecret, { isLoading }] = useRotateIdentitySecretMutation()
  const [secret, setSecret] = useState<string | null>(null)
  const { data: agent } = useCurrentAgentState()
  const demoHintId = useId()

  async function handleRotate() {
    try {
      setSecret((await rotateSecret().unwrap()).secret)
    } catch {
      toast.error(t('install.secure.secretFailed'))
    }
  }

  if (agent?.isDemo) {
    return (
      <>
        <Button className="self-start" disabled aria-describedby={demoHintId}>
          {hasSecret ? <RefreshCw /> : <KeyRound />}
          {hasSecret ? t('install.secure.rotate') : t('install.secure.generate')}
        </Button>
        <Alert role="note">
          <Info aria-hidden="true" />
          <AlertDescription id={demoHintId}>{t('install.secure.secretDemoDisabled')}</AlertDescription>
        </Alert>
      </>
    )
  }

  return (
    <>
      {hasSecret ? (
        <ConfirmDialog
          trigger={
            <Button variant="outline" className="self-start" disabled={isLoading}>
              <RefreshCw />
              {t('install.secure.rotate')}
            </Button>
          }
          title={t('install.secure.rotateConfirmTitle')}
          description={t('install.secure.rotateConfirmDescription')}
          confirmLabel={t('install.secure.rotateConfirm')}
          onConfirm={handleRotate}
        />
      ) : (
        <Button className="self-start" disabled={isLoading} onClick={handleRotate}>
          <KeyRound />
          {t('install.secure.generate')}
        </Button>
      )}

      <Dialog open={secret !== null} onOpenChange={(open) => !open && setSecret(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('install.secure.secretDialogTitle')}</DialogTitle>
            <DialogDescription>{t('install.secure.secretDialogDescription')}</DialogDescription>
          </DialogHeader>
          {secret ? <CodeBlock code={secret} copyLabel={t('install.secure.secretCopyLabel')} /> : null}
          <DialogFooter>
            <Button onClick={() => setSecret(null)}>{t('install.secure.done')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
