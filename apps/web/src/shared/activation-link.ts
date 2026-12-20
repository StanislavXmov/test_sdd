import { createContext } from 'react'

export const ActivationLink = createContext<() => string>(() => '')
