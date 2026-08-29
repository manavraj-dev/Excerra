import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  BaseEdge,
  getBezierPath,
  BackgroundVariant,
  Panel,
  MarkerType,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useStore } from '../store';
import type { EdgeProps, Connection, Node, NodeProps } from 'reactflow';
import type { Excerpt, Group } from '../types';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

function CustomExcerptNode({ data }: NodeProps) {
  const excerpt: Excerpt = data.excerpt;
  const { updateExcerpt, removeExcerpt, assignExcerptToGroup, groups, addTagToExcerpt, removeTagFromExcerpt } = useStore();
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(excerpt.text);
  const [showMenu, setShowMenu] = useState(false);
  const [tagInput, setTagInput] = useState('');

  const handleSave = () => {
    updateExcerpt(excerpt.id, { text: editText });
    setEditing(false);
  };

  return (
    <div
      className="react-flow__node-custom"
      style={{
        borderLeft: `4px solid ${excerpt.color}`,
      }}
    >
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />

      <div className="p-3 min-w-[220px] max-w-[320px]" onDoubleClick={() => setEditing(true)}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: excerpt.color }}
            />
            <span className="text-xs font-semibold text-gray-500">p. {excerpt.pageNumber}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500"
            >
              ⋮
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                removeExcerpt(excerpt.id);
              }}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-red-50 text-red-400 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        </div>

        {editing ? (
          <div>
            <textarea
              autoFocus
              value={editText}
              onChange={e => setEditText(e.target.value)}
              onBlur={handleSave}
              onKeyDown={e => {
                if (e.key === 'Enter' && e.metaKey) handleSave();
              }}
              className="w-full text-sm text-gray-800 bg-gray-50 border border-primary-200 rounded p-2 outline-none resize-none"
              rows={4}
              onClick={e => e.stopPropagation()}
            />
            <div className="flex justify-end mt-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleSave();
                }}
                className="text-xs px-2 py-1 bg-primary-600 text-white rounded hover:bg-primary-700"
              >
                Save (⌘↵)
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap break-words">
            {excerpt.text}
          </p>
        )}

        {excerpt.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {excerpt.tags.map(tag => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-primary-50 text-primary-700 rounded-full"
              >
                #{tag}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeTagFromExcerpt(excerpt.id, tag);
                  }}
                  className="hover:text-primary-900"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {tagInput !== '' || showMenu ? (
          <div className="mt-2 flex gap-1">
            <input
              autoFocus={showMenu}
              type="text"
              value={tagInput}
              placeholder="Add tag..."
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && tagInput.trim()) {
                  e.preventDefault();
                  addTagToExcerpt(excerpt.id, tagInput.trim().replace(/^#/, ''));
                  setTagInput('');
                }
              }}
              onClick={e => e.stopPropagation()}
              className="flex-1 text-xs border border-gray-200 rounded px-2 py-1 outline-none focus:border-primary-400"
            />
          </div>
        ) : null}

        {showMenu && (
          <div className="mt-2 border-t pt-2 space-y-2" onClick={e => e.stopPropagation()}>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Group</label>
              <select
                value={excerpt.groupId || ''}
                onChange={e => assignExcerptToGroup(excerpt.id, e.target.value || undefined)}
                className="w-full text-xs border border-gray-200 rounded px-2 py-1 outline-none"
              >
                <option value="">No Group</option>
                {groups.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(false);
              }}
              className="w-full text-xs py-1 text-gray-500 hover:text-gray-700"
            >
              Close menu
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function CustomGroupNode({ data }: NodeProps) {
  const group: Group = data.group;
  const { updateGroup, removeGroup, excerpts } = useStore();
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(group.name);

  const count = excerpts.filter(e => e.groupId === group.id).length;

  return (
    <div
      className="react-flow__node-group"
      style={{
        borderColor: group.color,
      }}
    >
      <div
        className="absolute -top-3 left-4 flex items-center gap-2 px-3 py-1 rounded-full shadow-md"
        style={{ backgroundColor: group.color, color: 'white' }}
        onDoubleClick={() => setEditing(true)}
      >
        {editing ? (
          <input
            autoFocus
            value={editName}
            onChange={e => setEditName(e.target.value)}
            onBlur={() => {
              updateGroup(group.id, { name: editName });
              setEditing(false);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                updateGroup(group.id, { name: editName });
                setEditing(false);
              }
            }}
            className="bg-transparent border-none outline-none text-white text-xs font-bold w-32"
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <span className="text-xs font-bold">{group.name}</span>
        )}
        <span className="text-xs opacity-80">{count} items</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            removeGroup(group.id);
          }}
          className="ml-1 hover:bg-white/20 rounded px-1"
        >
          ✕
        </button>
      </div>
      <div className="w-[400px] h-[300px] flex items-center justify-center text-gray-400 text-sm">
        Drop excerpts here to group them
      </div>
    </div>
  );
}

function CustomEdge(props: EdgeProps) {
  const [edgePath] = getBezierPath(props);
  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={props.markerEnd}
        style={{
          stroke: props.style?.stroke || '#9333ea',
          strokeWidth: 2,
        }}
      />
    </>
  );
}

const nodeTypes = {
  excerpt: CustomExcerptNode,
  group: CustomGroupNode,
};

const edgeTypes = {
  custom: CustomEdge,
};

function MindmapCanvas() {
  const { excerpts, groups, addGroup, highlightColors } = useStore();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState(highlightColors[1]);
  const [isExporting, setIsExporting] = useState(false);

  const existingExcerptIds = useMemo(() => new Set(nodes.map(n => n.id).filter(id => id.startsWith('excerpt-'))), [nodes]);
  const existingGroupIds = useMemo(() => new Set(nodes.map(n => n.id).filter(id => id.startsWith('group-'))), [nodes]);

  useEffect(() => {
    const newNodes: Node[] = [];

    excerpts.forEach((excerpt, i) => {
      const nodeId = `excerpt-${excerpt.id}`;
      if (!existingExcerptIds.has(nodeId)) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        newNodes.push({
          id: nodeId,
          type: 'excerpt',
          position: { x: 80 + col * 320, y: 80 + row * 280 },
          data: { excerpt },
        });
      }
    });

    groups.forEach(group => {
      const nodeId = `group-${group.id}`;
      if (!existingGroupIds.has(nodeId)) {
        newNodes.push({
          id: nodeId,
          type: 'group',
          position: { x: 100, y: groups.indexOf(group) * 400 + 50 },
          data: { group },
          style: { width: 400, height: 300 },
        });
      }
    });

    if (newNodes.length > 0) {
      setNodes(prev => [...prev, ...newNodes]);
    }
  }, [excerpts, groups, existingExcerptIds, existingGroupIds, setNodes]);

  useEffect(() => {
    setNodes(prev => prev.map(n => {
      if (n.id.startsWith('excerpt-')) {
        const excerptId = n.id.replace('excerpt-', '');
        const excerpt = excerpts.find(e => e.id === excerptId);
        if (excerpt) {
          return { ...n, data: { ...n.data, excerpt } };
        } else {
          return { ...n, hidden: true } as any;
        }
      }
      if (n.id.startsWith('group-')) {
        const groupId = n.id.replace('group-', '');
        const group = groups.find(g => g.id === groupId);
        if (group) {
          return { ...n, data: { ...n.data, group } };
        } else {
          return { ...n, hidden: true } as any;
        }
      }
      return n;
    }));
  }, [excerpts, groups, setNodes]);

  const onConnect = useCallback((params: Connection) => {
    setEdges(prev => addEdge({
      ...params,
      type: 'custom',
      animated: true,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: '#9333ea',
      },
      style: { stroke: '#9333ea' },
    }, prev));
  }, [setEdges]);

  const handleAddGroup = () => {
    if (!newGroupName.trim()) return;
    addGroup(newGroupName.trim(), newGroupColor);
    setNewGroupName('');
  };

  const onExportPDF = async () => {
    if (!reactFlowWrapper.current) return;
    setIsExporting(true);
    try {
      const flowEl = reactFlowWrapper.current.querySelector('.react-flow__viewport') as HTMLElement;
      const viewportEl = reactFlowWrapper.current.querySelector('.react-flow__renderer') as HTMLElement;
      if (!flowEl) return;

      const canvas = await html2canvas(viewportEl || flowEl, {
        backgroundColor: '#fafafa',
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [canvas.width, canvas.height],
      });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`mindmap-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleClearEdges = () => {
    setEdges([]);
  };

  const handleAddLinkMode = () => {
    alert('To create connections: drag from the right (source) handle of one node to the left (target) handle of another.');
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="flex items-center justify-between p-3 bg-white border-b border-gray-200 flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-primary-50 rounded-lg border border-primary-200">
            <span className="text-xs font-semibold text-primary-700">Excerpts: {excerpts.length}</span>
            <span className="text-gray-300">|</span>
            <span className="text-xs font-semibold text-primary-700">Groups: {groups.length}</span>
            <span className="text-gray-300">|</span>
            <span className="text-xs font-semibold text-primary-700">Links: {edges.length}</span>
          </div>

          <div className="flex items-center gap-1">
            <input
              type="text"
              value={newGroupName}
              onChange={e => setNewGroupName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddGroup()}
              placeholder="Group name..."
              className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none focus:border-primary-400 w-32"
            />
            <div className="flex -space-x-1">
              {highlightColors.map(c => (
                <button
                  key={c}
                  onClick={() => setNewGroupColor(c)}
                  className={`w-5 h-5 rounded-full border-2 border-white ${
                    newGroupColor === c ? 'ring-2 ring-gray-800' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <button
              onClick={handleAddGroup}
              disabled={!newGroupName.trim()}
              className="text-sm px-3 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition"
            >
              + Group
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleAddLinkMode}
            className="text-sm px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition flex items-center gap-1"
            title="Connect nodes by dragging between handles"
          >
            🔗 Connect
          </button>
          <button
            onClick={handleClearEdges}
            className="text-sm px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition"
          >
            Clear Links
          </button>
          <button
            onClick={onExportPDF}
            disabled={isExporting || nodes.length === 0}
            className="text-sm px-4 py-1.5 bg-gradient-to-r from-primary-600 to-pink-600 text-white rounded-lg hover:from-primary-700 hover:to-pink-700 disabled:opacity-40 disabled:cursor-not-allowed font-semibold transition shadow-md flex items-center gap-1.5"
          >
            {isExporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export as PDF
              </>
            )}
          </button>
        </div>
      </div>

      <div ref={reactFlowWrapper} className="flex-1 relative">
        <ReactFlow
          nodes={nodes.filter((n: any) => !n.hidden)}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          attributionPosition="bottom-left"
          defaultEdgeOptions={{
            type: 'custom',
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: '#9333ea',
            },
          }}
          onDragOver={(e) => e.preventDefault()}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1.5}
            color="#c084fc"
          />
          <Controls className="!bg-white !rounded-lg !shadow-lg !border border-gray-200" />
          <MiniMap
            pannable
            zoomable
            nodeColor={n => {
              if (n.type === 'group') return (n.data.group as Group).color;
              return (n.data.excerpt as Excerpt).color;
            }}
            className="!rounded-lg !shadow-lg !border border-gray-200"
          />
          {nodes.length === 0 && (
            <Panel position="top-center">
              <div className="mt-20 text-center bg-white/90 backdrop-blur rounded-xl p-8 border border-dashed border-primary-300 shadow-sm">
                <svg className="w-16 h-16 mx-auto text-primary-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <h3 className="text-lg font-semibold text-gray-700 mb-1">Mindmap Workspace</h3>
                <p className="text-gray-500 text-sm max-w-xs">
                  Highlight text in the PDF to create excerpts. They'll appear here automatically.
                  Drag nodes to arrange, connect them with edges, and organize into groups.
                </p>
              </div>
            </Panel>
          )}
        </ReactFlow>
      </div>
    </div>
  );
}

export default function MindmapWorkspace() {
  return (
    <ReactFlowProvider>
      <MindmapCanvas />
    </ReactFlowProvider>
  );
}
