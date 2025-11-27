from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional
import asyncio
import uuid
import time
from algorithms import (
    bubble_sort, selection_sort, insertion_sort, 
    merge_sort, quick_sort, heap_sort, radix_sort
)

app = FastAPI(title="Sorting Tournament API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Algorithm registry
ALGORITHMS = {
    'bubble': bubble_sort,
    'selection': selection_sort,
    'insertion': insertion_sort,
    'merge': merge_sort,
    'quick': quick_sort,
    'heap': heap_sort,
    'radix': radix_sort
}

# In-memory storage
tournaments = {}
active_connections: Dict[str, WebSocket] = {}


class TournamentCreate(BaseModel):
    algorithms: List[str]
    input_array: List[int]


class Match(BaseModel):
    id: str
    algo1: str
    algo2: str
    winner: Optional[str] = None


class Round(BaseModel):
    matches: List[Match]


class Tournament(BaseModel):
    id: str
    algorithms: List[str]
    input_array: List[int]
    rounds: List[Round]


@app.get("/")
async def root():
    return {"message": "Sorting Tournament API"}


@app.get("/algorithms/list")
async def list_algorithms():
    return {
        "algorithms": list(ALGORITHMS.keys())
    }


@app.post("/tournament/create")
async def create_tournament(data: TournamentCreate):
    tournament_id = str(uuid.uuid4())
    
    # Generate bracket
    algos = data.algorithms.copy()
    rounds = []
    
    while len(algos) > 1:
        round_matches = []
        for i in range(0, len(algos), 2):
            if i + 1 < len(algos):
                match = Match(
                    id=str(uuid.uuid4()),
                    algo1=algos[i],
                    algo2=algos[i + 1]
                )
                round_matches.append(match)
            else:
                # Bye - automatically advances
                round_matches.append(Match(
                    id=str(uuid.uuid4()),
                    algo1=algos[i],
                    algo2=algos[i],
                    winner=algos[i]
                ))
        
        rounds.append(Round(matches=round_matches))
        algos = [algos[i] for i in range(0, len(algos), 2)]
    
    tournament = Tournament(
        id=tournament_id,
        algorithms=data.algorithms,
        input_array=data.input_array,
        rounds=rounds
    )
    
    tournaments[tournament_id] = tournament
    return tournament


@app.post("/tournament/run-match")
async def run_match(data: dict):
    tournament_id = data['tournament_id']
    match_id = data['match_id']
    
    if tournament_id not in tournaments:
        return {"error": "Tournament not found"}
    
    tournament = tournaments[tournament_id]
    
    # Find the match
    match = None
    for round_data in tournament.rounds:
        for m in round_data.matches:
            if m.id == match_id:
                match = m
                break
    
    if not match:
        return {"error": "Match not found"}
    
    # Run both algorithms with visualization
    if tournament_id in active_connections:
        ws = active_connections[tournament_id]
        
        # Run algorithms concurrently
        results = await asyncio.gather(
            run_algorithm_with_steps(match.algo1, tournament.input_array.copy(), ws),
            run_algorithm_with_steps(match.algo2, tournament.input_array.copy(), ws)
        )
        
        # Determine winner by time
        winner = match.algo1 if results[0]['time'] < results[1]['time'] else match.algo2
        match.winner = winner
        
        await ws.send_json({
            "type": "complete",
            "winner": winner,
            "results": results
        })
        
        return {"winner": winner}
    
    return {"error": "WebSocket not connected"}


async def run_algorithm_with_steps(algo_name: str, array: List[int], ws: WebSocket):
    """Run sorting algorithm and stream steps to WebSocket"""
    algo_func = ALGORITHMS[algo_name]
    
    start_time = time.time()
    stats = {
        'comparisons': 0,
        'swaps': 0,
        'time': 0
    }
    
    async def step_callback(arr, active_indices=None):
        stats['comparisons'] += 1
        await ws.send_json({
            "type": "step",
            "algo": algo_name,
            "array": [{"value": v, "active": i in (active_indices or [])} 
                     for i, v in enumerate(arr)],
            "stats": stats
        })
        await asyncio.sleep(0.01)  # Animation delay
    
    def swap_callback():
        stats['swaps'] += 1
    
    # Run the sorting algorithm
    sorted_array = await algo_func(array, step_callback, swap_callback)
    
    end_time = time.time()
    stats['time'] = int((end_time - start_time) * 1000)
    
    return stats


@app.websocket("/ws/tournament/{tournament_id}")
async def websocket_endpoint(websocket: WebSocket, tournament_id: str):
    await websocket.accept()
    active_connections[tournament_id] = websocket
    
    try:
        while True:
            # Keep connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        if tournament_id in active_connections:
            del active_connections[tournament_id]


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)