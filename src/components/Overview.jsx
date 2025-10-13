import Contact from "./Contact";
import "./Overview.css";

export default function Overview() {
  return (
    <div className="overview">
      <div class="introduction"><span style={{paddingLeft: "30px"}}></span>Good ... what ever time it is! I am currently in the second year of undergraduate student from Chulalongkorn University. Due to the boredom, I had decided to make this website for showing the achievements and awards I got. Also, this website will show all (hopefully) of the things I am keen on. I make this website by using React and Vite framework. I am not sure this is a good website or not; nevertheless, I hope you can clearly see what I want to express which is the main point.</div>
      <div className="contacts">
          <div className="contact-text">
            Contact : 
          </div>
          <div className="contact-logos">
            <Contact className="github-logo" src="/assets/github_logo.png" description="Minyulite" link="https://github.com/Minyulite" />
            <Contact className="instagram-logo" src="/assets/linkedin_logo.png" description="Yanaphat Chatphokhinkun" link="https://www.linkedin.com/in/yanaphat-chatphokhinkun-b56710327/" />
            <Contact className="instagram-logo" src="/assets/facebook_logo.png" description="Yanaphat Chatphokhinkun" link="https://www.facebook.com/yanaphat.chatphokhinkun" />
            <Contact className="email-logo" src="/assets/gmail_logo.png" description="yanaphat.chatphokhinkun@gmail.com" />
            <Contact className="instagram-logo" src="/assets/instagram_logo.jpg" description="l.yf_2" link="https://www.instagram.com/l.yf_2/" />
            <div>
              Tel. +66-91-072-9367
            </div>

          </div>
      </div>
      {/* Ok, I mean I do not know what to say next, so it is short inevitably. */}
    </div>
  );
}