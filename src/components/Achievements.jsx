// import TOI19 from '../assets/TOI19.jpg';
import React from 'react';
import "./Achievements.css";

export default function Achievements() {

  // console.log(TOI19);
  
  const achievements = [
    {
      name: "19th Thailand Olympiad in Informatics (TOI19)",
      image: "/assets/TOI19.jpg",
      description: "This competition is about competitive programming. In other word, it is about solving some complex problems by programming. We have to use the concept of algorithm and mathematics in order to solve the problems. The selected students all over Thailand fought each other to win the medals."
    },
    {
      name: "Frontend & Backend Developer of Thinc. Club Chula 2025",
      image: "/assets/thinc_logo.jpg",
      description: "Thinc is the community for the developers in Chula that aims to create and invent useful things that members want to do. I am the part of the project called \"Event Finder\". It is a website that contains all the activities and events inside and outside Chula. The objective of this project is to help students find activities easier and faster.",
    },
    {
      name: "Member of AIESEC Chula 2025",
      image: "/assets/aiesec.jpg",
      description: "AIESEC is the club for the youth that are willing to be a volunteer. AIESEC aims to create a peaceful and supportive community all over the worlds. The members are from various countries and faculties. We communicate to each other by using English as the central language. I am in the Finance & Legality part of AIESEC."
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