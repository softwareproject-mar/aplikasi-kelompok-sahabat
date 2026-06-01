import { Card } from "./ui/card";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Heart, MessageCircle, Share2 } from "lucide-react";
import { Button } from "./ui/button";

interface ContentCardProps {
  image: string;
  title: string;
  description: string;
  category: string;
  likes: number;
  comments: number;
}

export function ContentCard({
  image,
  title,
  description,
  category,
  likes,
  comments,
}: ContentCardProps) {
  return (
    <Card className="overflow-hidden">
      <div className="relative aspect-video">
        <ImageWithFallback
          src={image}
          alt={title}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-2 left-2">
          <span className="px-2 py-1 rounded-full bg-black/60 text-white text-xs">
            {category}
          </span>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold mb-1">{title}</h3>
        <p className="text-sm text-muted-foreground mb-3">{description}</p>
        <div className="flex items-center justify-between">
          <div className="flex gap-4">
            <Button variant="ghost" size="sm" className="h-auto p-0 gap-1">
              <Heart className="h-4 w-4" />
              <span className="text-sm">{likes}</span>
            </Button>
            <Button variant="ghost" size="sm" className="h-auto p-0 gap-1">
              <MessageCircle className="h-4 w-4" />
              <span className="text-sm">{comments}</span>
            </Button>
          </div>
          <Button variant="ghost" size="sm" className="h-auto p-0">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
