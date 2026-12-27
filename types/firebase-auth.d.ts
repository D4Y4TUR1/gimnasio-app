// Firebase publica getReactNativePersistence solo en sus tipos de React Native, pero
// TypeScript resuelve 'firebase/auth' con los tipos web y no la encuentra. Esta
// declaración solo afecta a TypeScript (Metro no la usa) y copia la firma de
// node_modules/@firebase/auth/dist/rn/src/platform_react_native/persistence/react_native.d.ts.
import type { Persistence, ReactNativeAsyncStorage } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
