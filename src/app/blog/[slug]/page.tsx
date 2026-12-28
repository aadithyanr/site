import tx from "@/components/blog/Tablextract.module.css";
import Tablextract from "@/components/blog/Tablextract";
import { TransitionLink as Link } from "glimm/next";
import { notFound } from "next/navigation";
import { getPostData, getSortedPosts } from "@/lib/blogs";
import BlogMedia, { type BlogMediaKind } from "@/components/blog/BlogMedia";

const mediaMarker = /<p>\[\[media:(cracked|community|food)\]\]<\/p>/g;

export function generateStaticParams() {
  return getSortedPosts().map(({ id }) => ({ slug: id }));
}

const Post = async ({ params }: { params: { slug: string } }) => {
  let post;

  try {
    post = await getPostData(params.slug);
  } catch {
    notFound();
  }

  const isTablextract = params.slug === "tablextract";
  const marker = isTablextract ? /<p>\[\[tx:([a-z-]+)\]\]<\/p>/g : mediaMarker;

  return (
    <article className="article-page">
      <header className="article-header">
        <p className="article-category">{post.category}</p>
        <h1>{post.title}</h1>
        {post.description && <p className="article-deck">{post.description}</p>}
        <div className="article-meta">
          <time>{post.date}</time>
          <span>{post.readTime} min read</span>
        </div>
      </header>

      <div className={isTablextract ? `post ${tx.story}` : "post"}>
        {post.contentHtml
          .split(marker)
          .map((part, index) =>
            index % 2 === 0 ? (
              <div
                className="post-copy"
                dangerouslySetInnerHTML={{ __html: part }}
                key={`copy-${index}`}
              />
            ) : isTablextract ? (
              <Tablextract kind={part} key={part} />
            ) : (
              <BlogMedia kind={part as BlogMediaKind} key={`media-${part}`} />
            ),
          )}
      </div>

      <footer className="article-footer">
        <Link sweep={{ direction: "ttb" }} href="/blog">all writing</Link>
        <Link sweep={{ direction: "ttb" }} href="/">home</Link>
      </footer>
    </article>
  );
};

export default Post;
