import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const VideoCall = ({ socket, recipientId, onClose }) => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isCallStarted, setIsCallStarted] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [callerId, setCallerId] = useState(null);
  
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  
  const { user } = useAuth();
  
  // Initialize WebRTC
  useEffect(() => {
    // Set up socket event listeners for signaling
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
  
  // Set up local video stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, localVideoRef]);
  
  // Set up remote video stream
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, remoteVideoRef]);
  
  // Clean up streams when component unmounts
  useEffect(() => {
    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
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
        video: true
      });
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      alert('Could not access camera or microphone. Please check permissions.');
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
        offer: pc.localDescription
      });
      
      setIsCallStarted(true);
    } catch (error) {
      console.error('Error creating offer:', error);
      alert('Failed to start call. Please try again.');
    }
  };
  
  const handleIncomingCall = async ({ from, offer }) => {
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
      answer: pc.localDescription
    });
    
    setIsCallStarted(true);
    setIsIncomingCall(false);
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
  
  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl overflow-hidden">
        <div className="p-4 bg-gray-100 border-b flex justify-between items-center">
          <h3 className="text-lg font-semibold">
            {isCallStarted ? 'Call in Progress' : 'Start Call'}
          </h3>
          <button 
            onClick={endCall}
            className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
          >
            <PhoneOff size={20} />
          </button>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-2 gap-4">
            {/* Local video */}
            <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-2 left-2 text-white bg-black bg-opacity-50 px-2 py-1 rounded text-sm">
                You
              </div>
            </div>
            
            {/* Remote video */}
            <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video">
              {remoteStream ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">
                  {isCallStarted ? 'Connecting...' : 'No remote stream'}
                </div>
              )}
              {remoteStream && (
                <div className="absolute bottom-2 left-2 text-white bg-black bg-opacity-50 px-2 py-1 rounded text-sm">
                  Contact
                </div>
              )}
            </div>
          </div>
          
          {/* Call controls */}
          <div className="flex justify-center space-x-4 mt-6">
            <button
              onClick={toggleAudio}
              className={`p-3 rounded-full ${
                isAudioEnabled ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'
              }`}
            >
              {isAudioEnabled ? <Mic size={24} /> : <MicOff size={24} />}
            </button>
            
            <button
              onClick={toggleVideo}
              className={`p-3 rounded-full ${
                isVideoEnabled ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'
              }`}
            >
              {isVideoEnabled ? <Video size={24} /> : <VideoOff size={24} />}
            </button>
            
            {!isCallStarted ? (
              <button
                onClick={startCall}
                className="p-3 rounded-full bg-green-100 text-green-600"
              >
                <Phone size={24} />
              </button>
            ) : (
              <button
                onClick={endCall}
                className="p-3 rounded-full bg-red-100 text-red-600"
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

export default VideoCall;