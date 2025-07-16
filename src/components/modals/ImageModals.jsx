import "./ImageModals.css"

export default function ImageModals({ image, setModal }) {
  return (
    <div className="image-modals-bg">
      <button className="image-modals-cancel-btn" onClick={() => {
        setModal(false);
      }}>×</button>
      <div className="image-modals-content">
        <img className="image-modals" src={image} />
      </div>
    </div>
  )
}