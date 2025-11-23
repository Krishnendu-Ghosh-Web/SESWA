import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, Mic, MicOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const AudioCall = ({ socket, recipientId, onClose }) => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isCallStarted, setIsCallStarted] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [callerId, setCallerId] = useState(null);
  const [callDuration, setCallDuration] = useState(0);
  
  const remoteAudioRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const timerRef = useRef(null);
  
  const { user } = useAuth();
  
  // Initialize WebRTC
  useEffect(() => {
    if (socket) {
      socket.on('incoming-call', handleIncomingCall);
      socket.on('call-answered', handleCallAnswered);
      socket.on('ice-candidate', handleIceCandidate);
      socket.on('call-ended', handleCallEnded);
      
      return () => {
        socket.off('incoming-call', handleIncomingCall);
        socket.off('call-answered', handleCallAnswered);
        socket.off('ice-candidate', handleIceCandidate);
        socket.off('call-ended', handleCallEnded);
      };
    }
  }, [socket]);
  
  // Set up remote audio stream
  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, remoteAudioRef]);
  
  // Clean up streams when component unmounts
  useEffect(() => {
    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [localStream]);
  
  const createPeerConnection = () => {
    const configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    };
    
    const pc = new RTCPeerConnection(configuration);
    
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice-candidate', {
          to: recipientId || callerId,
          candidate: event.candidate
        });
      }
    };
    
    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };
    
    peerConnectionRef.current = pc;
    return pc;
  };
  
  const startLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false
      });
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };
  
  const startCall = async () => {
    const stream = await startLocalStream();
    if (!stream) return;
    
    const pc = createPeerConnection();
    
    // Add local stream tracks to peer connection
    stream.getTracks().forEach(track => {
      pc.addTrack(track, stream);
    });
    
    // Create and send offer
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      
      socket.emit('call-user', {
        to: recipientId,
        offer: pc.localDescription,
        callType: 'audio'
      });
      
      setIsCallStarted(true);
      startTimer();
    } catch (error) {
      console.error('Error creating offer:', error);
      alert('Failed to start call. Please try again.');
    }
  };
  
  const handleIncomingCall = async ({ from, offer, callType }) => {
    if (callType !== 'audio') return;
    
    setIsIncomingCall(true);
    setCallerId(from);
    
    // Auto-answer for demo purposes (you can add UI for accept/reject)
    const stream = await startLocalStream();
    if (!stream) return;
    
    const pc = createPeerConnection();
    
    // Add local stream tracks to peer connection
    stream.getTracks().forEach(track => {
      pc.addTrack(track, stream);
    });
    
    // Set remote description (offer)
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    
    // Create and send answer
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    
    socket.emit('answer-call', {
      to: from,
      answer: pc.localDescription,
      callType: 'audio'
    });
    
    setIsCallStarted(true);
    setIsIncomingCall(false);
    startTimer();
  };
  
  const handleCallAnswered = async ({ from, answer }) => {
    await peerConnectionRef.current.setRemoteDescription(
      new RTCSessionDescription(answer)
    );
  };
  
  const handleIceCandidate = async ({ from, candidate }) => {
    if (peerConnectionRef.current) {
      await peerConnectionRef.current.addIceCandidate(
        new RTCIceCandidate(candidate)
      );
    }
  };
  
  const handleCallEnded = () => {
    endCall();
  };
  
  const endCall = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    
    setLocalStream(null);
    setRemoteStream(null);
    setIsCallStarted(false);
    
    // Notify the other user that call has ended
    socket.emit('end-call', {
      to: recipientId || callerId
    });
    
    onClose();
  };
  
  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  };
  
  const startTimer = () => {
    setCallDuration(0);
    timerRef.current = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
  };
  
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
        <div className="p-4 bg-gray-100 border-b flex justify-between items-center">
          <h3 className="text-lg font-semibold">
            {isCallStarted ? 'Audio Call in Progress' : 'Start Audio Call'}
          </h3>
          <button 
            onClick={endCall}
            className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
          >
            <PhoneOff size={20} />
          </button>
        </div>
        
        <div className="p-6">
          <audio ref={remoteAudioRef} autoPlay />
          
          <div className="flex flex-col items-center justify-center py-8">
            <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <div className="text-blue-600 text-2xl font-bold">
                {recipientId ? recipientId.substring(0, 2).toUpperCase() : 'C'}
              </div>
            </div>
            
            <h3 className="text-xl font-semibold mb-2">
              {recipientId || 'Contact'}
            </h3>
            
            {isCallStarted && (
              <div className="text-gray-500 mb-6">
                {formatTime(callDuration)}
              </div>
            )}
            
            {/* Call status */}
            <div className="text-sm text-gray-500 mb-6">
              {isIncomingCall ? 'Incoming call...' : 
               isCallStarted ? 'Call connected' : 'Ready to call'}
            </div>
          </div>
          
          {/* Call controls */}
          <div className="flex justify-center space-x-6">
            <button
              onClick={toggleAudio}
              className={`p-4 rounded-full ${
                isAudioEnabled ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'
              }`}
            >
              {isAudioEnabled ? <Mic size={24} /> : <MicOff size={24} />}
            </button>
            
            {!isCallStarted ? (
              <button
                onClick={startCall}
                className="p-4 rounded-full bg-green-100 text-green-600"
              >
                <Phone size={24} />
              </button>
            ) : (
              <button
                onClick={endCall}
                className="p-4 rounded-full bg-red-100 text-red-600"
              >
                <PhoneOff size={24} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AudioCall;