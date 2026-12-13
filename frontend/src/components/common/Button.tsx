import type {
  ButtonHTMLAttributes,
} from "react";

interface ButtonProps extends
  ButtonHTMLAttributes<HTMLButtonElement> {

  isLoading?: boolean;
  loadingText?: string;
}

export default function Button({
  children,
}: ButtonProps) {

  return (
    <button>{children}</button>
  );

}