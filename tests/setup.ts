// Compile routes before browsers interact with a cold Next.js dev server.
export default async function setup() {
  for (const path of ["/login", "/staff", "/staff/admin", "/staff/organizations", "/staff/organizations/new", "/staff/organizations/00000000-0000-0000-0000-000000000000", "/staff/teachers", "/staff/teachers/new", "/staff/teachers/00000000-0000-0000-0000-000000000000", "/staff/classes", "/staff/classes/new", "/staff/classes/00000000-0000-0000-0000-000000000000", "/staff/documents", "/staff/documents/new", "/staff/documents/00000000-0000-0000-0000-000000000000"]) {
    const response = await fetch(`http://127.0.0.1:3100${path}`);
    if (!response.ok) throw new Error(`Cannot prepare route ${path}: ${response.status}`);
    await response.text();
  }
}
