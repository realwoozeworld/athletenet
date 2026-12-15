export function isMissingSchemaTableError(error: {
  code?: string;
  message: string;
}) {
  return (
    error.code === "PGRST205" ||
    /could not find the table .* in the schema cache/i.test(error.message)
  );
}
