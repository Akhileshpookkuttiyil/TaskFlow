import { useState, type ReactNode, type RefObject } from 'react'
import { Eye, EyeOff } from 'lucide-react'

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
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>

      <div className="group relative">
        {icon && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 transition-colors duration-150 ${
              error ? 'text-red-500' : 'text-slate-400 group-focus-within:text-teal-700'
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
          className={`block h-11 w-full rounded-lg border bg-white text-base text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500 md:text-sm ${
            icon ? 'pl-10' : 'pl-3.5'
          } ${isPassword ? 'auth-password-input pr-11' : 'pr-3.5'} ${
            error
              ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
              : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
          }`}
        />

        {isPassword && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            ) : (
              <Eye aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-1.5 break-words text-xs leading-snug text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
