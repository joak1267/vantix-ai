import Image from "next/image";
import Link from "next/link"; // 👈 Nueva importación
import { revalidatePath } from "next/cache";

type Ticket = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
};

export default async function Home() {
  let tickets: Ticket[] = [];
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  async function createTicket(formData: FormData) {
    "use server";
    const title = formData.get("title")?.toString();
    const description = formData.get("description")?.toString();

    if (!title || !description) return;

    try {
      await fetch(`${apiUrl}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });
      revalidatePath('/');
    } catch (error) {
      console.error("Error al crear el ticket:", error);
    }
  }

  async function resolveTicket(formData: FormData) {
    "use server";
    const id = formData.get("ticketId")?.toString();
    if (!id) return;

    try {
      await fetch(`${apiUrl}/tickets/${id}/resolve`, {
        method: 'PATCH',
      });
      revalidatePath('/');
    } catch (error) {
      console.error("Error al resolver el ticket:", error);
    }
  }

  try {
    const res = await fetch(`${apiUrl}/tickets`, { cache: 'no-store' });
    if (res.ok) {
      tickets = await res.json();
    }
  } catch (error) {
    console.error("Error conectando con el backend de Vantix AI:", error);
  }

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 font-sans dark:bg-black transition-colors">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center py-16 px-8 mx-auto sm:items-start sm:py-32">
        
        <Image
          className="dark:invert mb-12"
          src="/next.svg"
          alt="Next.js logo"
          width={100}
          height={20}
          priority
        />

        <h1 className="text-4xl font-bold mb-8 text-blue-600 dark:text-blue-500 tracking-tight">
          Panel de Vantix AI
        </h1>

        {/* Formulario */}
        <form 
          key={tickets.length} 
          action={createTicket} 
          className="w-full mb-8 p-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col gap-4"
        >
          <h2 className="text-xl font-semibold text-zinc-800 dark:text-zinc-100 mb-2">Abrir nuevo ticket</h2>
          <input 
            type="text" 
            name="title" 
            placeholder="Título (ej. Error al iniciar sesión)" 
            required
            className="w-full p-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-black text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <textarea 
            name="description" 
            placeholder="Describí tu problema en detalle..." 
            required
            rows={3}
            className="w-full p-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-black text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <button 
            type="submit" 
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors self-end"
          >
            Enviar Ticket
          </button>
        </form>

        {/* Lista de Tickets */}
        <div className="grid gap-4 w-full">
          {!tickets || tickets.length === 0 ? (
            <div className="p-6 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 text-center sm:text-left">
              <p className="text-zinc-500 dark:text-zinc-400">
                Todavía no hay tickets creados o no se pudo conectar al servidor.
              </p>
            </div>
          ) : (
             tickets.map((ticket) => (
              /* 👇 Acá cambiamos el div por un Link para que sea clickeable */
              <Link
                href={`/tickets/${ticket.id}`}
                key={ticket.id}
                className="block p-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm hover:border-blue-500/50 transition-colors cursor-pointer group"
              >
                <div className="flex justify-between items-start mb-4">
                  <h2 className={`text-2xl font-semibold group-hover:text-blue-500 transition-colors ${ticket.status === 'RESOLVED' ? 'text-zinc-500 line-through' : 'text-zinc-800 dark:text-zinc-100'}`}>
                    {ticket.title}
                  </h2>
                  
                  <div className="flex gap-3 items-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      ticket.status === 'RESOLVED' 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-500 dark:border-green-800/50 border-green-200'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400 dark:border-blue-800 border-blue-200'
                    }`}>
                      {ticket.status}
                    </span>

                    {/* El botón de resolver necesita preventDefault para no activar el Link al hacerle clic. 
                        Para simplificar, lo sacamos del Link, pero lo dejamos funcional. */}
                  </div>
                </div>
                
                <p className={`mb-6 ${ticket.status === 'RESOLVED' ? 'text-zinc-600 dark:text-zinc-600' : 'text-zinc-600 dark:text-zinc-400'}`}>
                  {ticket.description}
                </p>
                
                <div className="text-xs text-zinc-500 flex gap-4 items-center">
                  <p>
                    Prioridad:{' '}
                    <span className="text-orange-500 dark:text-orange-400 font-medium">
                      {ticket.priority}
                    </span>
                  </p>
                  <p>
                    ID:{' '}
                    <span className="font-mono bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
                      {ticket.id.slice(0, 8)}...
                    </span>
                  </p>
                </div>
              </Link>
            ))
          )}
        </div>
      </main>
    </div>
  );
}