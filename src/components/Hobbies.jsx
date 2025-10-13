import React, { useState } from "react";
import './Hobbies.css';
import Header from "./Header";
import HobbyModals from "./modals/HobbyModals";

export default function Hobbies() {
  const hobbies = [
    {
      name: "Football",
      media: [{"mediaType": "video", "src": "/assets/football.mp4"},],
      description: "Normally, I always play football when I have free time. Not because I really like it but I don't have others thing to do TT. However, it is not that bad. I just practice dribbling and juggling the ball. The most proudest moment about football might be the time I juggled more than 100 times.",
    },
    {
      name: "Guitar",
      media: [{"mediaType": "image", "src": "/assets/guitar1.jpg"}],
      description: "Back when I was in Grade 5, that was the first time I had ever touched guitar. I had practiced for almost 1 year then stopped playing it until the summer of 2025. I really like to play guitar because it gives me a relax atmosphere and it is fun to play. Right now, even though I am not that good at playing guitar, I can still play some of the basic songs especially Sam Smith's.",
    },
    {
      name: "Snooker",
      media: [{"mediaType": "video", "src": "/assets/snooker.mp4"}],
      description: "Snooker, for me, might be one of the most underrated sports I have ever played. I mean maybe it is true that it doesn't require that much power and strength. On the other hand, when considering its difficulty, it is very hard to play. I had practiced for almost 2 years, and then stopped when I became highschool student. [I used to be the representative of Chiang Mai to take part on the snooker competition :)]",
    },
  ];

  const [states, setStates] = useState(hobbies.map(hobby => false));

  const [modalStates, setModalStates] = useState(hobbies.map(hobby => false));

  // const mouseEnterHandler = (e, index) => {
  //   setState((currentState) => {
  //     currentState[index] = true;
  //     console.log(currentState);
  //     return currentState;
  //   });
  // };

  // const mouseLeaveHandler = (e, index) => {
  //   setState((currentState) => {
  //     currentState[index] = false;
  //     return currentState;
  //   });
  // }
  
  return (
    <div className="hobbies">
      {
        hobbies.map((hobby, index) => {
          return (
            <React.Fragment key={index}>
              <div className="hobby"
                onClick={() => {
                  setModalStates((currentState) => {
                    currentState[index] = true;
                    return [...currentState];
                  });
                }} 
                onMouseEnter={() => {
                  setStates((currentState) => {
                    // console.log(index);
                    currentState[index] = true;
                    // console.log(currentState);
                    return [...currentState];
                  });
                }} 
                onMouseLeave={() => {
                  setStates((currentState) => {
                    // console.log(index);
                    currentState[index] = false;
                    // console.log(currentState);
                    return [...currentState];
                  })
                  setStates([false, false]);
                }}>
                <div className="hobby-name">{hobby.name}</div>
                { states[index] && (
                  <div className="hobby-description">
                    {hobby.description}
                  </div>
                )}
              </div>
              {/* { modalStates[index] && <HobbyModals images={["/assets/profile-image.jpg", "/assets/profile-image2.jpg"]} setModalStates={setModalStates} index={index} /> } */}
              { modalStates[index] && <HobbyModals images={hobby.media} setModalStates={setModalStates} index={index} /> }
            </React.Fragment>
          )
        })
      }
    </div>
  );
}