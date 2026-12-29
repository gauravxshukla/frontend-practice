import { memo } from 'react';
import { ExternalLink } from 'lucide-react';
import type { BlogPost } from '../../lib/content/blog';

type RowPost = Pick<BlogPost, 'id' | 'title' | 'url'> & { company: string };

interface BlogRowProps {
  post: RowPost;
  read: boolean;
  onOpen: (id: string) => void;
}

function BlogRow({ post, read, onOpen }: BlogRowProps) {
  return (
    <a
      href={post.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`question-row blog-row${read ? ' is-read' : ''}`}
      onClick={() => onOpen(post.id)}
    >
      <span className={`blog-dot${read ? '' : ' unread'}`} aria-hidden />
      <span className="question-row-title">
        {!read && <span className="sr-only">Unread: </span>}
        {post.title}
      </span>
      {post.company && <span className="tag">{post.company}</span>}
      <ExternalLink size={14} className="muted" aria-label="Opens in a new tab" role="img" />
    </a>
  );
}

export default memo(BlogRow);
