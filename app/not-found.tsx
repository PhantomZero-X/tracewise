import Link from "next/link";

export default function NotFound() {
  return (
    <section className="hero">
      <h1>404</h1>
      <p className="lede">That page does not exist.</p>
      <Link className="btn" href="/">Back home</Link>
    </section>
  );
}
