import { useState } from "react";
import "./HobbyModals.css";

export default function HobbyModals({ images, setModalStates, index }) {
  const [imageIdx, setImageIdx] = useState(0);

  return (
    <div className="hobby-modals-bg" onClick={(e) => {
      if(e.target === e.currentTarget) {
        setModalStates(currentState => {
          currentState[index] = false;
          return [...currentState];
        });
      }
    }}>
      <button className="hobby-modals-cancel-btn" onClick={() => {
        setModalStates(currentState => {
          currentState[index] = false;
          return [...currentState];
        });
      }}>×</button>
      <div className="hobby-modals-content">
        { imageIdx? (
          <div><button className="change-page-btn left-btn" onClick={() => {
            setImageIdx(currentState => currentState - 1);
          }}>&lt;</button></div>
        ) : (<div style={{opacity: 0}}><button className="change-page-btn left-btn not-show">&lt;</button></div>
        )}
        
        {images[imageIdx].mediaType === "image"? (
          <div><img style={{width: "30%"}} src={images[imageIdx].src} /></div>
        ) : (
          <video width="30%" controls>
            <source src={images[imageIdx].src}></source>
            There is an ERROR!
          </video>
        )}

        { imageIdx + 1 < images.length? (
          <div><button className="change-page-btn right-btn" onClick={() => {
            setImageIdx(currentState => currentState + 1);
          }}>&gt;</button></div>
        ) : (<div style={{"opacity": 0}}><button className="change-page-btn left-btn not-show">&gt;</button></div>
        )}
        
      </div>
    </div>
  );
}