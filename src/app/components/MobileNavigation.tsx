import { Home, Compass, Heart, User } from "lucide-react";
import { Button } from "./ui/button";

export function MobileNavigation() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="flex items-center justify-around px-4 py-2">
        <Button variant="ghost" size="icon" className="flex flex-col h-auto py-2 gap-1">
          <Home className="h-5 w-5" />
          <span className="text-xs">Home</span>
        </Button>
        <Button variant="ghost" size="icon" className="flex flex-col h-auto py-2 gap-1">
          <Compass className="h-5 w-5" />
          <span className="text-xs">Explore</span>
        </Button>
        <Button variant="ghost" size="icon" className="flex flex-col h-auto py-2 gap-1">
          <Heart className="h-5 w-5" />
          <span className="text-xs">Favorites</span>
        </Button>
        <Button variant="ghost" size="icon" className="flex flex-col h-auto py-2 gap-1">
          <User className="h-5 w-5" />
          <span className="text-xs">Profile</span>
        </Button>
      </div>
    </nav>
  );
}
