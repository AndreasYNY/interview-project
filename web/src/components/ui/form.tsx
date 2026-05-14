import type { ReactNode } from 'react';
import { Label } from './label';

export const Form = ({ children }: { children: ReactNode }) => <>{children}</>;
export const FormItem = ({ children }: { children: ReactNode }) => <div className="space-y-2">{children}</div>;
export const FormLabel = Label;
export const FormControl = ({ children }: { children: ReactNode }) => <>{children}</>;
export const FormMessage = ({ children }: { children?: ReactNode }) => children ? <p className="text-sm text-destructive">{children}</p> : null;
