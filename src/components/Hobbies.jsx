import React, { useState } from "react";
import './Hobbies.css';
import Header from "./Header";
import HobbyModals from "./modals/HobbyModals";

export default function Hobbies() {
  const hobbies = [
    {
      name: "Football",
      "media-type": "video",
      media: "src/assets/football.mp4",
      description: "Normally, I always play football when I have free time. Not because I really like it but I don't have others thing to do TT. However, it is not that bad. I just practice dribbling and juggling the ball. The most proudest moment about football might be the time I juggled more than 100 times.",
    },
    {
      name: "Snooker",
      "media-type": "image",
      media: "src/assets/football.mp4",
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
              { modalStates[index] && <HobbyModals images={["src/assets/profile-image.jpg", "src/assets/profile-image2.jpg", "src/assets/profile-image2.jpg"]} setModalStates={setModalStates} index={index} /> }
            </React.Fragment>
          )
        })
      }
    </div>
  );
}