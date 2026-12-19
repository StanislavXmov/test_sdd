import { useContext } from 'react'
import { createLazyFileRoute } from '@tanstack/react-router'
import { ActivationPage } from '@features/activation'
import { ActivationLink } from '@shared/activation-link'

export const Route = createLazyFileRoute('/activate')({ component: Activate })

function Activate() {
  const takeToken = useContext(ActivationLink)
  return <ActivationPage takeToken={takeToken} />
}
