"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function sair() {
    setLoading(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Erro ao sair da conta. Tente novamente.");
      setLoading(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="mt-auto border-t border-white/10 pt-4">
      <button
        type="button"
        onClick={sair}
        disabled={loading}
        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
      >
        <LogOut size={18} />
        {loading ? "Saindo..." : "Sair da conta"}
      </button>
    </div>
  );
}