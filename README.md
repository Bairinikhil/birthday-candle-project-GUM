# 🎂 GUM Birthday Party

An interactive multiplayer birthday celebration app with live video chat, 3D cake, and synchronized candle blowing!

## ✨ Features

- 🎥 **Live Video Chat** - See everyone celebrating together using LiveKit
- 🎂 **3D Birthday Cake** - Beautiful interactive cake rendered with Three.js
- 🔥 **Blow Detection** - Use your camera and microphone to blow out the candle
- 🎵 **Birthday Song** - Plays automatically when the candle is blown
- 🎊 **Confetti Celebration** - Synchronized celebration across all participants
- 👥 **Multiplayer** - Real-time synchronization using Socket.io
- 📱 **Mobile Responsive** - Works on phones, tablets, and desktops

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- LiveKit Cloud account (free tier available)

### Local Development

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd GUM
   ```

2. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Configure environment variables**
   - Copy `server/.env.example` to `server/.env`
   - Add your LiveKit credentials

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open the app**
   - Navigate to `http://localhost:3001/lobby.html`
   - Create or join a room
   - Share the room code with friends!

## 📦 Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for complete deployment instructions to Railway, Vercel, or Render.

## 🎮 How to Use

1. **Host creates a room** - Click "Create Room" and get a unique room code
2. **Share the code** - Send the 6-character code to friends
3. **Join the party** - Others enter the code and join the room
4. **Choose birthday person** - Host selects who's celebrating
5. **Blow the candle** - The birthday person blows toward their camera
6. **Celebrate!** - Watch the candle go out, confetti fall, and birthday song play!

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript
- **3D Graphics**: Three.js
- **Real-time Communication**: Socket.io
- **Video Chat**: LiveKit
- **Face Detection**: MediaPipe
- **Backend**: Node.js, Express

## 📁 Project Structure

```
GUM/
├── lobby.html              # Landing page & room creation
├── room.html               # Main celebration room
├── happy-birthday-266285.mp3  # Birthday song
├── server/                 # Backend server
│   ├── server.js          # Express + Socket.io server
│   ├── roomManager.js     # Room state management
│   ├── livekitManager.js  # Video token generation
│   └── package.json       # Server dependencies
└── DEPLOYMENT.md          # Deployment guide
```

## 🔒 Security

- LiveKit uses JWT tokens for secure video access
- Room codes are randomly generated
- Environment variables protect API credentials

## 📝 License

MIT License - feel free to use for your celebrations!

## 🎉 Contributing

Contributions welcome! Feel free to open issues or pull requests.

---

**Made with ❤️ for birthdays everywhere**
