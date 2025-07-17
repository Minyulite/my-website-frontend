import TOI19 from '../../public/assets/TOI19.jpg';
import React from 'react';
import "./Achievements.css";

export default function Achievements() {

  // console.log(TOI19);
  
  const achievements = [
    {
      name: "Thailand Olympiad in Informatics 19th",
      image: "../public/assets/TOI19.jpg",
      description: "This competition is about competitive programming. To summarize, the selected students all over Thailand fought each other for the medals."
    },
    {
      name: "Thailand Olympiad in Informatics 19th",
      image: "../public/assets/TOI19.jpg",
      description: "This competition is about competitive programming. To summarize, the selected students all over Thailand fought each other for the medals."
    },
    {
      name: "Thailand Olympiad in Informatics 19th",
      image: "../public/assets/TOI19.jpg",
      description: "This competition is about competitive programming. To summarize, the selected students all over Thailand fought each other for the medals."
    }
  ]
  return (
    <div className="achievements-div">
      {achievements.map((achievement, index) => {
        return (
          <div key={index} className="achievement-div">
            <div className="achievement-left">
              <img className="achievement-image" src={achievement.image}></img>
            </div>
            <div>
              {achievement.name}
            </div>
            <div>
              {achievement.description}
            </div>
          </div>
        );
      })}
    </div>
  );
}