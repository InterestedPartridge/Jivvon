import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { familyAPI } from '../services/api';
import {
  Users,
  Plus,
  Copy,
  Check,
  UserPlus,
  Loader2,
  Crown,
  X,
} from 'lucide-react';
import { differenceInYears } from 'date-fns';

export default function Family() {
  const { patient } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [family, setFamily] = useState(null);
  const [members, setMembers] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState({ familyName: '', inviteCode: '' });

  useEffect(() => {
    loadFamily();
  }, []);

  const loadFamily = async () => {
    try {
      const response = await familyAPI.getMyFamily();
      setFamily(response.data);
      if (response.data) {
        const membersRes = await familyAPI.getMembers();
        setMembers(membersRes.data || []);
      }
    } catch (error) {
      // No family yet
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await familyAPI.create({ name: formData.familyName });
      toast.success('Family group created!');
      setShowCreateModal(false);
      setFormData({ familyName: '', inviteCode: '' });
      loadFamily();
    } catch (error) {
      toast.error('Failed to create family');
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    try {
      await familyAPI.join({ inviteCode: formData.inviteCode });
      toast.success('Joined family group!');
      setShowJoinModal(false);
      setFormData({ familyName: '', inviteCode: '' });
      loadFamily();
    } catch (error) {
      toast.error('Invalid invite code');
    }
  };

  const copyInviteCode = () => {
    navigator.clipboard.writeText(family.inviteCode);
    setCopied(true);
    toast.success('Invite code copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return null;
    return differenceInYears(new Date(), new Date(dateOfBirth));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Family Members
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Manage your family group and share health records
          </p>
        </div>
        {!family && (
          <div className="flex gap-3">
            <button
              onClick={() => setShowJoinModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-colors"
              style={{ 
                backgroundColor: 'var(--bg-card)', 
                border: '1px solid var(--border-primary)',
                color: 'var(--text-primary)'
              }}
            >
              <UserPlus className="w-5 h-5" />
              Join Family
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-white transition-all hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="w-5 h-5" />
              Create Family
            </button>
          </div>
        )}
      </div>

      {family ? (
        <>
          {/* Family Info Card */}
          <div
            className="p-6 rounded-xl border"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--info-bg)' }}
                >
                  <Users className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {family.name}
                  </h2>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {members.length} member{members.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </div>

            {/* Invite Code */}
            <div
              className="p-4 rounded-lg flex items-center justify-between"
              style={{ backgroundColor: 'var(--bg-secondary)' }}
            >
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Invite Code
                </p>
                <p className="text-lg font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                  {family.inviteCode}
                </p>
              </div>
              <button
                onClick={copyInviteCode}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors"
                style={{ 
                  backgroundColor: copied ? 'var(--success-bg)' : 'var(--bg-card)',
                  color: copied ? 'var(--success)' : 'var(--text-primary)',
                  border: '1px solid var(--border-primary)'
                }}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Members Table */}
          <div
            className="rounded-xl border overflow-hidden"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}
          >
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-secondary)' }}>
                    <th className="text-left px-6 py-4 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Member
                    </th>
                    <th className="text-left px-6 py-4 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Age
                    </th>
                    <th className="text-left px-6 py-4 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Role
                    </th>
                    <th className="text-left px-6 py-4 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-secondary)' }}>
                  {members.map((member, index) => {
                    const isOwner = member.id === family.ownerId;
                    const isCurrentUser = member.id === patient?.id;
                    
                    return (
                      <tr
                        key={member.id}
                        className="transition-colors"
                        style={{ borderColor: 'var(--border-secondary)' }}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                              style={{ 
                                backgroundColor: isCurrentUser 
                                  ? 'var(--accent-primary)' 
                                  : `hsl(${(index * 60) % 360}, 60%, 50%)`
                              }}
                            >
                              {member.fullName?.charAt(0) || 'U'}
                            </div>
                            <div>
                              <p className="font-medium flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                                {member.fullName}
                                {isCurrentUser && (
                                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--info-bg)', color: 'var(--accent-primary)' }}>
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4" style={{ color: 'var(--text-secondary)' }}>
                          {calculateAge(member.dateOfBirth) || '-'}
                        </td>
                        <td className="px-6 py-4">
                          {isOwner ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' }}>
                              <Crown className="w-3 h-3" />
                              Owner
                            </span>
                          ) : (
                            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                              Member
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success)' }}>
                            Active
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* No family state */
        <div
          className="rounded-xl border p-12 text-center"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}
        >
          <div
            className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
            style={{ backgroundColor: 'var(--bg-secondary)' }}
          >
            <Users className="w-10 h-10" style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
            No Family Group Yet
          </h2>
          <p className="mb-6 max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
            Create a family group to share health records and medication schedules with your loved ones, or join an existing family with an invite code.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => setShowJoinModal(true)}
              className="flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors"
              style={{ 
                backgroundColor: 'var(--bg-secondary)', 
                color: 'var(--text-primary)'
              }}
            >
              <UserPlus className="w-5 h-5" />
              Join with Code
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-6 py-3 rounded-lg font-medium text-white transition-all hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="w-5 h-5" />
              Create Family
            </button>
          </div>
        </div>
      )}

      {/* Create Family Modal */}
      {showCreateModal && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowCreateModal(false)}
          tabIndex={-1}
          ref={(el) => el?.focus()}
        >
          <div 
            className="w-full max-w-md rounded-xl shadow-xl fade-in"
            style={{ backgroundColor: 'var(--bg-card)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--border-primary)' }}>
              <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                Create Family Group
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Family Name
                </label>
                <input
                  type="text"
                  value={formData.familyName}
                  onChange={(e) => setFormData({ ...formData, familyName: e.target.value })}
                  placeholder="e.g., The Smiths"
                  required
                  className="w-full px-4 py-3 rounded-lg transition-all focus:outline-none focus:ring-2"
                  style={{ 
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-primary)',
                    color: 'var(--text-primary)'
                  }}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-5 py-3 rounded-lg font-medium transition-colors"
                  style={{ 
                    backgroundColor: 'var(--bg-tertiary)',
                    color: 'var(--text-primary)'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-5 py-3 rounded-lg font-medium text-white transition-all hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Create Family
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Family Modal */}
      {showJoinModal && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowJoinModal(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowJoinModal(false)}
          tabIndex={-1}
          ref={(el) => el?.focus()}
        >
          <div 
            className="w-full max-w-md rounded-xl shadow-xl fade-in"
            style={{ backgroundColor: 'var(--bg-card)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--border-primary)' }}>
              <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                Join Family Group
              </h2>
              <button
                onClick={() => setShowJoinModal(false)}
                className="p-2 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleJoin} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Invite Code
                </label>
                <input
                  type="text"
                  value={formData.inviteCode}
                  onChange={(e) => setFormData({ ...formData, inviteCode: e.target.value.toUpperCase() })}
                  placeholder="Enter invite code"
                  required
                  className="w-full px-4 py-3 rounded-lg transition-all focus:outline-none focus:ring-2 font-mono text-center text-lg tracking-wider"
                  style={{ 
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-primary)',
                    color: 'var(--text-primary)'
                  }}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="flex-1 px-5 py-3 rounded-lg font-medium transition-colors"
                  style={{ 
                    backgroundColor: 'var(--bg-tertiary)',
                    color: 'var(--text-primary)'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-5 py-3 rounded-lg font-medium text-white transition-all hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Join Family
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
