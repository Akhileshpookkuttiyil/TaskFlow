import { useState, type ReactNode, type RefObject } from 'react'
import { EyeIcon, EyeOffIcon } from './AuthIcons'

interface AuthFormFieldProps {
  id: string
  name: string
  label: string
  type: 'text' | 'email' | 'password'
  value: string
  placeholder: string
  autoComplete: string
  disabled?: boolean
  required?: boolean
  error?: string
  icon?: ReactNode
  inputRef?: RefObject<HTMLInputElement | null>
  onChange: (value: string) => void
}

export function AuthFormField({
  id,
  name,
  label,
  type,
  value,
  placeholder,
  autoComplete,
  disabled = false,
  required = false,
  error,
  icon,
  inputRef,
  onChange,
}: AuthFormFieldProps) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type
  const errorId = `${id}-error`

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13.5px] font-medium text-[#1E293B]">
        {label}
      </label>

      <div className="group relative">
        {icon && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 transition-colors duration-150 ${
              error
                ? 'text-[#B42318]'
                : 'text-[#7B8B9C] group-focus-within:text-[#4A6B82]'
            }`}
          >
            {icon}
          </span>
        )}

        <input
          ref={inputRef}
          id={id}
          name={name}
          type={resolvedType}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`block h-[45px] w-full rounded-[8px] border bg-white text-[14px] text-[#141923] placeholder:text-[#8A97A8] shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:border-[#DCE3EC] disabled:bg-[#F1F5F9] disabled:text-[#64748B] ${
            icon ? 'pl-10' : 'pl-3.5'
          } ${isPassword ? 'auth-password-input pr-11' : 'pr-3.5'} ${
            error
              ? 'border-[#C94A4A] focus:border-[#B42318] focus:ring-[#C94A4A]/15'
              : 'border-[#CFD8E3] hover:border-[#A8B7C7] focus:border-[#4A6B82] focus:ring-[#4A6B82]/15'
          }`}
        />

        {isPassword && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-[#64748B] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#4A6B82] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-1.5 break-words text-[13px] leading-snug text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  )
}
