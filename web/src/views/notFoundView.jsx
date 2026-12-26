import { Link, useSearchParams } from "react-router-dom";
import { Bot, ArrowLeft } from "lucide-react";

export default function NotFoundView() {
  const [searchParams] = useSearchParams();
  const error = searchParams.get("error");

  return (
    <div className="min-h-screen w-full bg-canvas flex items-center justify-center p-4 sm:p-6 select-none">
      <div className="w-full max-w-md bg-card rounded-3xl p-8 sm:p-10 flex flex-col items-center text-center shadow-2xl border border-placeholder/20">
        
        {/* Grobot Bot Icon Badge */}
        <div className="size-20 rounded-full bg-track flex items-center justify-center text-mint mb-6 shadow-inner">
          <Bot size={44} strokeWidth={1.75} />
        </div>

        {/* Status / Code */}
        <span className="text-xs uppercase tracking-widest text-mint font-medium mb-1">
          {error ? "Authentication Notice" : "404 Error"}
        </span>

        {/* Heading */}
        <h1 className="text-2xl sm:text-3xl font-medium text-text-main tracking-tight mb-2">
          {error ? "Something went wrong" : "Page not found"}
        </h1>

        {/* Message */}
        <p className="text-xs sm:text-sm font-light text-text-muted leading-relaxed mb-6 max-w-xs">
          {error === "account_already_linked_to_different_user"
            ? "The account you're trying to connect already belongs to another Grobot user. If that's you, sign in with that account — otherwise switch accounts on GitHub/Google and try again."
            : error
            ? `Authentication issue (${error.replace(/_/g, " ")}). Please try again.`
            : "The page or robot you are looking for doesn't exist or has been moved."}
        </p>

        {/* Action Button */}
        <Link
          to={error === "account_already_linked_to_different_user" ? "/profile" : "/login"}
          className="w-full py-3 px-6 rounded-full bg-mint text-[#181A19] font-medium text-sm sm:text-base hover:brightness-105 active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft size={18} />
          <span>{error === "account_already_linked_to_different_user" ? "Back to Profile" : "Back to safety"}</span>
        </Link>
      </div>
    </div>
  );
}

