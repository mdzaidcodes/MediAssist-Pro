# MediAssist Pro

**AI-Powered Medical Assistant for Healthcare Professionals**

MediAssist Pro is a comprehensive medical consultation and patient management system that leverages artificial intelligence to streamline healthcare workflows. The platform enables doctors to conduct consultations, manage patient records, analyze medical documents, and generate AI-powered diagnostic suggestions.

---

## 🌟 Key Features

### 🎤 Voice-Powered Consultations
- **Audio Recording**: Record doctor-patient conversations with automatic transcription
- **Symptom Extraction**: AI automatically extracts and categorizes symptoms from conversations
- **Auto-Fill**: Diagnosis, medications, and health tips are automatically generated based on symptoms

### 🩺 Intelligent Diagnosis Support
- **AI-Powered Suggestions**: Generate potential diagnoses based on patient symptoms and medical history
- **Patient Context**: Considers age, gender, weight, allergies, and chronic conditions
- **Real-time Generation**: Fields populate automatically as symptoms are entered (2-second debounce)
- **Smart Updates**: Only the latest AI response is displayed, preventing outdated suggestions

### 💊 Comprehensive Patient Management
- **Patient Profiles**: Complete medical records including vitals, allergies, and chronic conditions
- **Consultation History**: View and edit all past consultations with full details
- **Document Management**: Upload and manage medical documents (lab reports, X-rays, prescriptions)
- **Search & Filter**: Quick patient search and filtering capabilities

### 📄 Medical Document Analysis
- **Document Upload**: Support for PDFs, images, and text files
- **AI Analysis**: Automatic analysis of medical documents using LLM and vision models
- **Document Viewer**: View and download documents directly from the platform

### 🔒 Security & Authentication
- **User Authentication**: Secure login and registration system
- **Protected Routes**: Role-based access control
- **Session Management**: Secure session handling

---

## 🏗️ Technology Stack

### Frontend
- **Framework**: Next.js 14 (React 18)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Framer Motion for animations
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **State Management**: Zustand
- **Notifications**: SweetAlert2

### Backend
- **Framework**: FastAPI (Python)
- **Database**: SQLite with SQLAlchemy ORM
- **Authentication**: JWT tokens with bcrypt
- **AI Models**: 
  - Ollama (LLaMA 3) for text generation
  - Whisper for speech-to-text
  - LLaVA for medical image analysis
- **File Processing**: PyPDF2, Pillow

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **Python** (v3.10 or higher) - [Download](https://www.python.org/)
- **Ollama** (for AI features) - [Download](https://ollama.ai/)

---

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/mediassist-pro.git
cd mediassist-pro
```

### 2. Backend Setup

#### Step 2.1: Navigate to Backend Directory
```bash
cd backend
```

#### Step 2.2: Create Virtual Environment
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

#### Step 2.3: Install Dependencies
```bash
pip install -r requirements.txt
```

#### Step 2.4: Configure Environment Variables
Create a `.env` file in the `backend` directory:
```env
# Database
DATABASE_URL=sqlite:///./mediassist.db

# JWT Authentication
SECRET_KEY=your-secret-key-here-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# AI Configuration
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3:8b

# API Configuration
API_HOST=0.0.0.0
API_PORT=8000
```

#### Step 2.5: Install and Setup Ollama

**Download and Install Ollama**:
- Visit [ollama.ai](https://ollama.ai/) and download for your OS
- Follow the installation instructions

**Pull the Required Model**:
```bash
ollama pull llama3:8b
```

**Verify Ollama is Running**:
```bash
# The Ollama service should start automatically
# Check if it's running:
curl http://localhost:11434/api/tags
```

#### Step 2.6: Initialize Database
The database will be created automatically on first run. To manually initialize:
```bash
python -c "from database import init_db; init_db()"
```

#### Step 2.7: Start Backend Server
```bash
uvicorn main:app --reload
```

The backend API will be available at `http://localhost:8000`

### 3. Frontend Setup

#### Step 3.1: Navigate to Frontend Directory
Open a new terminal window:
```bash
cd frontend
```

#### Step 3.2: Install Dependencies
```bash
npm install
```

#### Step 3.3: Configure Environment Variables
Create a `.env.local` file in the `frontend` directory:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

#### Step 3.4: Start Development Server
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

---

## 🎯 Usage Guide

### First Time Setup

1. **Access the Application**
   - Open your browser and go to `http://localhost:3000`

2. **Create an Account**
   - Click "Register" on the login page
   - Fill in your details (username, email, password)
   - Click "Create Account"

3. **Login**
   - Use your credentials to log in
   - You'll be redirected to the dashboard

### Adding a Patient

1. **Navigate to Dashboard**
   - Click "New Patient" or use the "+" button

2. **Enter Patient Information**
   - Fill in required fields: First Name, Last Name, Age
   - Optional: Add medical history, allergies, chronic conditions
   - Use voice input for faster data entry

3. **Save Patient**
   - Click "Register Patient"
   - Patient will appear in your dashboard

### Conducting a Consultation

1. **Select Patient**
   - Click on a patient card from the dashboard
   - Or use "Start Consultation" quick action

2. **Record or Enter Symptoms**
   - **Option A**: Click the microphone to record conversation
   - **Option B**: Manually type symptoms in the text field

3. **AI Auto-Generation**
   - After entering symptoms, wait 2 seconds
   - AI automatically generates:
     - Diagnosis
     - Medication recommendations
     - Health tips

4. **Review and Edit**
   - Review AI suggestions
   - Edit any field as needed
   - Add additional medicines or tips

5. **Save Consultation**
   - Click "Save Consultation"
   - Consultation is saved to patient history

### Viewing Past Consultations

1. **Go to Patient Overview**
   - Navigate to patient detail page
   - View "Recent Activity" section

2. **Click on Consultation**
   - Click any consultation card
   - All details load automatically
   - Edit and re-save if needed

### Uploading Documents

1. **Navigate to Documents Tab**
   - Select patient
   - Click "Documents" tab

2. **Upload File**
   - Click "Choose File"
   - Select document (PDF, image, etc.)
   - Choose document type
   - Click "Upload"

3. **AI Analysis**
   - Document is automatically analyzed
   - View analysis results
   - Download or view document

---

## 🏃‍♂️ Quick Start Checklist

- [ ] Install Node.js, Python, and Ollama
- [ ] Clone the repository
- [ ] Setup backend virtual environment
- [ ] Install backend dependencies (`pip install -r requirements.txt`)
- [ ] Create backend `.env` file
- [ ] Pull Ollama model (`ollama pull llama3:8b`)
- [ ] Start backend server (`uvicorn main:app --reload`)
- [ ] Install frontend dependencies (`npm install`)
- [ ] Create frontend `.env.local` file
- [ ] Start frontend server (`npm run dev`)
- [ ] Access application at `http://localhost:3000`
- [ ] Register an account and start using!

---

## 🔧 Troubleshooting

### Backend Issues

**Database Connection Error**
```bash
# Delete existing database and reinitialize
rm mediassist.db
python -c "from database import init_db; init_db()"
```

**Ollama Not Responding**
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Restart Ollama service
# macOS/Linux: sudo systemctl restart ollama
# Windows: Restart the Ollama application
```

**Missing Dependencies**
```bash
# Reinstall all dependencies
pip install --upgrade -r requirements.txt
```

### Frontend Issues

**Port Already in Use**
```bash
# Use a different port
npm run dev -- -p 3001
```

**API Connection Failed**
- Verify backend is running on `http://localhost:8000`
- Check `.env.local` has correct `NEXT_PUBLIC_API_URL`
- Ensure no CORS issues (backend allows `http://localhost:3000`)

**Build Errors**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## 📁 Project Structure

```
mediassist-pro/
├── backend/
│   ├── main.py                 # FastAPI application entry point
│   ├── database.py             # Database configuration
│   ├── models.py               # SQLAlchemy models
│   ├── models_auth.py          # Authentication models
│   ├── schemas.py              # Pydantic schemas
│   ├── schemas_auth.py         # Auth schemas
│   ├── routers/                # API endpoints
│   │   ├── auth.py            # Authentication routes
│   │   ├── patients.py        # Patient management
│   │   ├── conversations.py   # Consultation management
│   │   ├── diagnosis.py       # AI diagnosis routes
│   │   ├── documents.py       # Document management
│   │   └── transcription.py   # Audio transcription
│   ├── services/               # Business logic
│   │   ├── ai_service.py      # AI integration
│   │   ├── auth_service.py    # Authentication logic
│   │   └── transcription_service.py
│   └── requirements.txt        # Python dependencies
│
├── frontend/
│   ├── app/                    # Next.js pages
│   │   ├── page.tsx           # Dashboard
│   │   ├── login/             # Login page
│   │   ├── register/          # Registration page
│   │   └── patients/          # Patient pages
│   ├── components/             # React components
│   │   ├── AudioRecorder.tsx
│   │   ├── ConsultationPanel.tsx
│   │   ├── DocumentUpload.tsx
│   │   ├── Navbar.tsx
│   │   └── PatientCard.tsx
│   ├── store/                  # State management
│   │   ├── authStore.ts
│   │   └── patientStore.ts
│   ├── utils/                  # Utilities
│   └── package.json            # Node dependencies
│
└── README.md
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

This project is licensed under the MIT License.

---

## 🆘 Support

For support, please open an issue in the GitHub repository or contact the development team.

---

## 🙏 Acknowledgments

- **Ollama** for providing local LLM capabilities
- **OpenAI Whisper** for speech-to-text functionality
- **FastAPI** for the excellent backend framework
- **Next.js** team for the amazing React framework

---

**Made with ❤️ for Healthcare Professionals**
