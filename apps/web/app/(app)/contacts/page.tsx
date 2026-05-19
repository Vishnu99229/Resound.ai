import { ContactList } from '@/components/contacts/contact-list';

export default function ContactsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Contacts</h1>
        <p className="text-muted-foreground">
          Unified contact graph from all connected CRMs.
        </p>
      </div>
      <ContactList />
    </div>
  );
}
