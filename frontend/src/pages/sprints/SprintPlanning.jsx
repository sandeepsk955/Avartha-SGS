// SprintPlanning.jsx
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { sprintBacklogAPI, sprintsAPI } from '../../services/api';

const SprintPlanning = () => {
  const { sprintId } = useParams();
  const [available, setAvailable] = useState([]);
  const [backlog, setBacklog] = useState([]);
  const [projectId, setProjectId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSprintDetails();
  }, [sprintId]);

  useEffect(() => {
    if (projectId) fetchAvailable();
  }, [projectId]);

  const fetchSprintDetails = async () => {
    try {
      const res = await sprintsAPI.getOne(sprintId);
      setProjectId(res.data.project_id);
      fetchBacklog();
    } catch (err) {
      console.error('Error fetching sprint:', err);
    }
  };

  const fetchAvailable = async () => {
    try {
      const res = await sprintBacklogAPI.getAvailableStories(projectId);
      setAvailable(res.data.stories.filter(s => !s.in_sprint));
    } catch (err) {
      console.error('Error fetching available stories:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBacklog = async () => {
    try {
      const res = await sprintBacklogAPI.getSprintBacklog(sprintId);
      setBacklog(res.data.items || []);
    } catch (err) {
      console.error('Error fetching sprint backlog:', err);
    }
  };

  const add = async (storyId) => {
    try {
      await sprintBacklogAPI.addStoryToSprint(sprintId, storyId);
      fetchAvailable();
      fetchBacklog();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add story');
    }
  };

  const remove = async (storyId) => {
    try {
      await sprintBacklogAPI.removeStoryFromSprint(sprintId, storyId);
      fetchAvailable();
      fetchBacklog();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to remove story');
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Sprint Planning</h1>
      <div className="grid grid-cols-2 gap-4">
        {/* Available Stories */}
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-bold mb-3">Available Approved Stories</h2>
          {available.length === 0 ? (
            <p className="text-gray-500 text-sm">No available stories</p>
          ) : (
            available.map(s => (
              <div key={s.id} className="border p-2 mb-2 rounded">
                <p className="font-semibold">{s.title}</p>
                <p className="text-sm text-gray-600">{s.effort_points || 0} pts</p>
                <button
                  onClick={() => add(s.id)}
                  className="bg-blue-500 text-white px-2 py-1 rounded text-sm mt-1 hover:bg-blue-600"
                >
                  Add →
                </button>
              </div>
            ))
          )}
        </div>

        {/* Sprint Backlog */}
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-bold mb-3">Sprint Backlog</h2>
          {backlog.length === 0 ? (
            <p className="text-gray-500 text-sm">No stories in sprint yet</p>
          ) : (
            backlog.map(b => (
              <div key={b.id} className="border p-2 mb-2 rounded bg-green-50">
                <p className="font-semibold">{b.title}</p>
                <p className="text-sm text-gray-600">{b.effort_points || 0} pts</p>
                <button
                  onClick={() => remove(b.user_story_id)}
                  className="bg-red-500 text-white px-2 py-1 rounded text-sm mt-1 hover:bg-red-600"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SprintPlanning;