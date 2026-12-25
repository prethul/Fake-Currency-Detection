import { createContext, useContext } from "react";
export const Locale = createContext(false);
export function useText() {
  const bn = useContext(Locale);
  return (en: string, bangla: string) => (bn ? bangla : en);
}
export const warning = "Demo result — AI model is not connected.";
