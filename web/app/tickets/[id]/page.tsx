import Link from "next/link";
import { revalidatePath } from "next/cache";

// Tipamos los datos para TypeScript
type Ticket = { id: string; title: string; description: string; status: string; priority: string; };
type Message = { id: string; content: string; senderType: string; createdAt: string; };

export default async function TicketChatPage({ params }: { params: Promise<{ id: string }> }) {
  // En Next.js 15+, params es una promesa que hay que resolver
  const resolvedParams = await params;
  const ticketId = resolvedParams.id;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  // 🔥 ACCIÓN: Enviar un mensaje nuevo
  async function sendMessage(formData: FormData) {
    "use server";
    const content = formData.get("content")?.toString();
    if (!content) return;

    try {
      await fetch(`${apiUrl}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId, content }),
      });
      revalidatePath(`/tickets/${ticketId}`); // Recargamos solo esta página
    } catch (error) {
      console.error("Error al enviar el mensaje:", error);
    }
  }

  // 📡 Pedimos los datos al backend en paralelo
  const [ticketRes, messagesRes] = await Promise.all([
    fetch(`${apiUrl}/tickets/${ticketId}`, { cache: 'no-store' }),
    fetch(`${apiUrl}/messages/${ticketId}`, { cache: 'no-store' })
  ]);

  const ticket: Ticket = ticketRes.ok ? await ticketRes.json() : null;
  const messages: Message[] = messagesRes.ok ? await messagesRes.json() : [];

  if (!ticket) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
        <h1 className="text-2xl mb-4">Ticket no encontrado</h1>
        <Link href="/" className="text-blue-500 hover:underline">Volver al panel</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 font-sans dark:bg-black text-zinc-100">
      {/* 🟢 HEADER DEL TICKET */}
      <header className="p-6 bg-zinc-900 border-b border-zinc-800 flex flex-col gap-4">
        <Link href="/" className="text-sm text-zinc-400 hover:text-white transition-colors">
          ← Volver al Panel
        </Link>
        <div>
          <div className="flex justify-between items-center mb-2">
            <h1 className="text-2xl font-bold">{ticket.title}</h1>
            <span className="bg-blue-900/50 text-blue-400 px-3 py-1 rounded-full text-xs font-bold border border-blue-800">
              {ticket.status}
            </span>
          </div>
          <p className="text-zinc-400 text-sm">{ticket.description}</p>
        </div>
      </header>

      {/* 💬 HISTORIAL DE MENSAJES */}
      <main className="flex-1 p-6 overflow-y-auto flex flex-col gap-4 max-w-4xl mx-auto w-full">
        {messages.length === 0 ? (
          <p className="text-center text-zinc-500 my-8">Aún no hay mensajes. ¡Escribí el primero!</p>
        ) : (
          messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`max-w-[80%] p-4 rounded-xl ${
                msg.senderType === 'USER' 
                  ? 'bg-blue-600 text-white self-end rounded-br-sm' 
                  : 'bg-zinc-800 text-zinc-200 self-start rounded-bl-sm'
              }`}
            >
              <p>{msg.content}</p>
              <span className="text-[10px] opacity-60 mt-2 block text-right">
                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))
        )}
      </main>

      {/* ⌨️ CAJA PARA ESCRIBIR */}
      <footer className="p-4 bg-zinc-900 border-t border-zinc-800">
        <form action={sendMessage} className="max-w-4xl mx-auto flex gap-2">
          <input 
            type="text" 
            name="content" 
            placeholder="Escribí tu respuesta..." 
            autoComplete="off"
            className="flex-1 p-3 rounded-lg border border-zinc-700 bg-black text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <button 
            type="submit" 
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            Enviar
          </button>
        </form>
      </footer>
    </div>
  );
}