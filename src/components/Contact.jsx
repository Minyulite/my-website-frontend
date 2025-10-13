export default function Contact({ className, src, description, link }) {
  return (
    <div>
      <a href={link} target="_blank"><img className={className} src={src}></img></a>
      <span>{description}</span>
    </div>
  )
}