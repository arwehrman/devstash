import { FormField } from "@/components/auth/FormField";

// "New password" and its confirmation, for forms that replace an existing password.
// The ids are also the form field names that the server actions read.
export function NewPasswordFields() {
  return (
    <>
      <FormField
        id="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
      />
      <FormField
        id="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
      />
    </>
  );
}
